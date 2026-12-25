import SwiftUI
import WebKit
import UIKit
import Foundation
import CoreTransferable
import UniformTypeIdentifiers
import UserNotifications

final class FridgeNotificationDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application:UIApplication,didFinishLaunchingWithOptions launchOptions:[UIApplication.LaunchOptionsKey:Any]?=nil)->Bool {
        UNUserNotificationCenter.current().delegate=self
        return true
    }
    nonisolated func userNotificationCenter(_ center:UNUserNotificationCenter,willPresent notification:UNNotification,withCompletionHandler completionHandler:@escaping (UNNotificationPresentationOptions)->Void) {
        completionHandler([.banner,.sound])
    }
}

@main
@MainActor
struct FridgeApp: App {
    @StateObject private var model=FridgeModel()
    @UIApplicationDelegateAdaptor(FridgeNotificationDelegate.self) private var notificationDelegate
    var body: some Scene { WindowGroup { RootView(model:model).preferredColorScheme(model.preferredScheme).environment(\.layoutDirection,model.locale=="ar" ? .rightToLeft:.leftToRight) } }
}
@MainActor
struct RootView: View {
    @ObservedObject var model:FridgeModel
    @StateObject private var collections:NativeCollections
    @Environment(\.scenePhase) private var scenePhase
    init(model:FridgeModel) {
        self.model=model
        _collections=StateObject(wrappedValue:NativeCollections(legacy:model.pantry))
    }
    var body: some View {
        Group {
            if let error=model.initializationError {
                ContentUnavailableView { Label("Unable to load app",systemImage:"exclamationmark.triangle") } description: {Text(error)}
            } else {
                TabView(selection:$model.tab) {
                    NavigationStack { PantryView(model:model) }
                        .tabItem{Label{Text(verbatim:model.string("pantry"))}icon:{Image(systemName:"refrigerator")}}.tag(AppSection.pantry)
                    NavigationStack { RecipesView(model:model) }
                        .tabItem{Label{Text(verbatim:model.string("recipes"))}icon:{Image(systemName:"book.closed")}}.tag(AppSection.recipes)
                }.sheet(isPresented:$model.showAbout){
                    NavigationStack{SettingsView(model:model)}
                        .presentationDetents([.fraction(0.91)])
                        .presentationDragIndicator(.visible)
                        .presentationCornerRadius(32)
                        .modifier(FridgeSettingsMaterial())
                }
            }
        }
        .environmentObject(collections)
        .tint(SignaturePalette.accent)
        .environment(\.defaultMinListRowHeight,52)
        .onAppear { if model.initializationError==nil { collections.restoreActive(model) } }
        .onChange(of:model.pantry) { _,value in collections.capturePantry(value) }
        .task { await model.refreshNewYearNotification() }
        .onChange(of:model.localeChoice) { _,_ in Task { await model.refreshNewYearNotification() } }
        .onChange(of:scenePhase) { _,phase in if phase == .active { Task { await model.refreshNewYearNotification() } } }
    }
}
@MainActor
struct AppControls: ToolbarContent {
    @ObservedObject var model:FridgeModel
    @Environment(\.colorScheme) private var scheme
    var body: some ToolbarContent {
        ToolbarItemGroup(placement:.topBarTrailing) {
            Button {model.toggleTheme(current:scheme)} label:{Image(systemName:"circle.lefthalf.filled")}
                .accessibilityLabel(model.accessible("theme"))
            Button {model.showAbout=true} label:{Image(systemName:model.symbolic ? "globe":"gearshape")}
                .accessibilityLabel(model.symbolic ? "Language / Settings" : model.accessible("settings"))
        }
    }
}
@MainActor
struct PantryView: View {
    @ObservedObject var model:FridgeModel
    @EnvironmentObject private var collections:NativeCollections
    @FocusState private var ingredientFocused:Bool
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var body: some View {
        ScrollViewReader { reader in
        List {
            Section {
                NativeApplianceScene(model:model,onAdd:{
                    withAnimation(reduceMotion ? nil : .easeInOut(duration:0.18)){reader.scrollTo("ingredient-search-row",anchor:.center)}
                    ingredientFocused=true
                })
                    .frame(height:340)
                    .listRowInsets(EdgeInsets(top:0,leading:0,bottom:0,trailing:0))
                    .listRowBackground(Color.clear)
                    .listRowSeparator(.hidden)
                HStack {
                    Text(verbatim:model.string("items",["n":model.pantry.count]))
                        .font(.subheadline).foregroundStyle(.secondary)
                    Spacer(minLength:0)
                }
                .listRowInsets(EdgeInsets(top:4,leading:16,bottom:4,trailing:16))
                .listRowBackground(Color.clear).listRowSeparator(.hidden)
            }
            Section {
                NavigationLink { FridgeManagerView(model:model) } label:{
                    Label {
                        HStack {
                            Text(verbatim:model.string("fridges"))
                            Spacer()
                            Text(verbatim:collections.activeName(model)).foregroundStyle(.secondary)
                        }
                    } icon:{Image(systemName:"refrigerator")}
                }.accessibilityIdentifier("fridge-manager")
                NavigationLink { ShoppingListView(model:model) } label:{
                    Label {
                        HStack {
                            Text(verbatim:model.string("shoppingList"))
                            Spacer()
                            Text(verbatim:String(collections.activeShopping.count)).foregroundStyle(.secondary)
                        }
                    } icon:{Image(systemName:"cart")}
                }.accessibilityIdentifier("shopping-list")
            }
            Section {
                if model.pantryRows.isEmpty {
                    HStack(spacing:12) {
                        FridgeStillLife().frame(width:124,height:88)
                        Text(verbatim:model.string("emptyPantry")).font(.subheadline).foregroundStyle(.secondary)
                    }.accessibilityElement(children:.combine)
                }
                ForEach(model.pantryRows) {item in
                    HStack {
                        let label=model.ingredientText(item.id,item.name)
                        VStack(alignment:.leading,spacing:2) {
                            Text(verbatim:label.text)
                        }
                        Spacer()
                        Button(role:.destructive){model.remove(item.id)}label:{Image(systemName:"minus.circle")}
                            .buttonStyle(.plain).foregroundStyle(.red).accessibilityLabel(model.accessible("remove",["name":model.ingredientName(item.id,item.name)]))
                    }
                    .swipeActions {Button(role:.destructive){model.remove(item.id)} label:{Label("Remove",systemImage:"trash")}}
                }
            } header:{
                VStack(alignment:.leading,spacing:12) {
                    Text(verbatim:model.string("inPantry")).font(.footnote.weight(.semibold))
                }.textCase(nil)
            } footer:{Text(verbatim:model.string("items",["n":model.pantry.count]))}
            Section {
                HStack {
                    TextField(text:$model.query,prompt:Text(verbatim:model.string("search"))){ Text(verbatim:model.string("search")) }
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .submitLabel(.search)
                        .onSubmit{model.submitIngredient()}
                        .accessibilityIdentifier("ingredient-search")
                        .focused($ingredientFocused)
                    Button{model.submitIngredient()}label:{Image(systemName:"plus.circle.fill").font(.title2)}
                        .buttonStyle(.borderless).accessibilityLabel(model.accessible("addMatching"))
                }.id("ingredient-search-row")
                if let error=model.searchError{Text(verbatim:error).foregroundStyle(.secondary)}
                if model.suggestions(model.query).isEmpty {
                    Text(verbatim:model.string("noMatching")).foregroundStyle(.secondary)
                } else {
                    ForEach(model.suggestions(model.query)){item in
                        Button{model.add(item.id)}label:{
                            HStack {
                                let label=model.ingredientText(item.id,item.name)
                                VStack(alignment:.leading,spacing:2){
                                    Text(verbatim:label.text).foregroundStyle(.primary)
                                }
                                Spacer();Text(verbatim:model.string("add")).foregroundStyle(Color.accentColor)
                            }
                        }.buttonStyle(.plain)
                    }
                }
            } header: { Text(verbatim:model.string("addIngredient")) } footer:{Text(verbatim:model.contentLanguageSummary)}
            Section {
                Button{model.sample()}label:{Label{Text(verbatim:model.string("sample"))}icon:{Image(systemName:"sparkles")}}
                    .accessibilityIdentifier("sample-pantry")
                Button(role:.destructive){model.clear()}label:{Text(verbatim:model.string("clear"))}.disabled(model.pantry.isEmpty)
                Button{model.tab = .recipes}label:{Label{Text(verbatim:model.string("view"))}icon:{Image(systemName:"arrow.right")}}
            } footer:{Label{Text(verbatim:model.string("stored"))}icon:{Image(systemName:"checkmark.circle")}.foregroundStyle(.secondary)}
        }
        .scrollContentBackground(.hidden).background(SignaturePalette.canvas).navigationTitle(Text(verbatim:model.string("pantry")))
        }
        .toolbar{AppControls(model:model)}
    }
}
@available(iOS 26.0, *)
@MainActor
struct NativeGlassModeBar:View {
    @ObservedObject var model:FridgeModel
    @Namespace private var glass
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var body:some View {
        GlassEffectContainer(spacing:8) {
            HStack(spacing:8) {
                ForEach(RecommendationMode.allCases,id:\.self){mode in
                    if model.mode == mode {
                        modeButton(mode).glassEffect(.regular.interactive(),in:.capsule).glassEffectID("ranking-segment",in:glass)
                    } else {modeButton(mode)}
                }
            }
        }
    }
    private func modeButton(_ mode:RecommendationMode)->some View {
        Button {
            withAnimation(reduceMotion ? nil : .spring(response:0.28,dampingFraction:0.7)){model.mode=mode}
        } label:{Text(verbatim:model.string(mode == .inverse ? "missing":"available")).font(.subheadline.weight(model.mode==mode ? .semibold:.regular)).frame(maxWidth:.infinity,minHeight:44).contentShape(Rectangle())}
        .buttonStyle(.plain)
        .foregroundStyle(model.mode==mode ? Color.accentColor:Color.secondary)
        .accessibilityAddTraits(model.mode==mode ? [.isSelected]:[])
        .accessibilityIdentifier(mode == .inverse ? "mode-inverse":"mode-normal")
    }
}
@MainActor
struct RankingModeBar:View {
    @ObservedObject var model:FridgeModel
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    var body:some View {
        if #available(iOS 26.0,*), !reduceTransparency {NativeGlassModeBar(model:model)}
        else {
            Picker(selection:$model.mode,label:Text(verbatim:model.string("ranking"))){
                Text(verbatim:model.string("missing")).tag(RecommendationMode.inverse)
                Text(verbatim:model.string("available")).tag(RecommendationMode.normal)
            }.pickerStyle(.segmented)
        }
    }
}
@MainActor
struct RecipeFilters: View {
    @ObservedObject var model:FridgeModel
    var body:some View {
        Menu {
            Picker(selection:$model.country,label:Text(verbatim:model.string("country"))){
                Text(verbatim:model.string("all")).tag("")
                ForEach(model.countries,id:\.self){Text(verbatim:model.countryName($0)).tag($0)}
            }
            Picker(selection:$model.category,label:Text(verbatim:model.string("meal"))){
                Text(verbatim:model.string("all")).tag("")
                ForEach(model.categories,id:\.self){Text(verbatim:model.string($0)).tag($0)}
            }
            Picker(selection:$model.maxMinutes,label:Text(verbatim:model.string("time"))){
                Text(verbatim:model.string("any")).tag(0)
                ForEach([15,30,60,120],id:\.self){Text(verbatim:model.string("min",["n":$0])).tag($0)}
            }
        } label: { Label{Text(verbatim:model.string("filters"))}icon:{Image(systemName:"line.3.horizontal.decrease.circle")} }
    }
}
@MainActor
struct RecipesView: View {
    @ObservedObject var model:FridgeModel
    @State private var selected:RankRow?
    @State private var selectedChallenge=false
    @State private var shown=12
    @State private var previousRandomID:String?
    var body:some View {
        let results=model.ranked
        // Never use rounded percentages to infer a zero: a candidate must
        // genuinely have no matching canonical pantry IDs.
        let impossible = model.pantry.isEmpty
            ? ChallengeChoice.emptyPantryRows(model.data.recipes, filter:RecipeFilter(
                country:model.country.isEmpty ? nil:model.country,
                category:model.category.isEmpty ? nil:model.category,
                maxMinutes:model.maxMinutes==0 ? nil:model.maxMinutes
            ))
            : results.filter{$0.total>0 && $0.matched==0}
        ScrollViewReader { proxy in
        List {
            Section {
                RankingModeBar(model:model)
                RecipeFilters(model:model)
                if !results.isEmpty {Text(verbatim:model.string("results",["n":results.count,"m":results.filter{$0.matched==0}.count])).font(.caption).foregroundStyle(.secondary)}
            }
            Section {
                TimelineView(.everyMinute) { timeline in
                    if let daily = ChallengeChoice.daily(impossible, now: timeline.date) {
                        Button { selectedChallenge=true; selected=daily } label: {
                            VStack(alignment:.leading,spacing:7) {
                                Label{Text(verbatim:model.string("dailyChallenge")).font(.headline)}icon:{Image(systemName:"calendar")}
                                Text(verbatim:model.recipeName(daily.recipe))
                                    .font(.subheadline).foregroundStyle(.primary)
                                    .multilineTextAlignment(.leading)
                                Text(verbatim:model.string("matched")+" "+Ranker.percentage(daily.compatibility))
                                    .font(.caption.monospacedDigit()).foregroundStyle(Color.accentColor)
                            }.frame(maxWidth:.infinity,alignment:.leading)
                        }.buttonStyle(.plain).accessibilityIdentifier("daily-challenge")
                    } else {
                        VStack(alignment:.leading,spacing:5) {
                            Label{Text(verbatim:model.string("dailyChallenge")).font(.headline)}icon:{Image(systemName:"calendar")}
                            Text(verbatim:model.string("challengeNone")).font(.subheadline).foregroundStyle(.secondary)
                        }.accessibilityIdentifier("no-zero-match")
                    }
                }
                Button {
                    let alternatives=impossible.filter{$0.id != previousRandomID}
                    if let picked=(alternatives.isEmpty ? impossible : alternatives).randomElement() {
                        previousRandomID=picked.id
                        selectedChallenge=true
                        selected=picked
                    }
                } label:{
                    Label{Text(verbatim:model.string("randomChallenge"))}icon:{Image(systemName:"dice")}
                }.disabled(impossible.isEmpty).accessibilityIdentifier("random-challenge")
                NavigationLink { AdvancedChallengeView(model:model) } label:{
                    Label{Text(verbatim:model.string("advancedChallenge"))}icon:{Image(systemName:"slider.horizontal.3")}
                }.accessibilityIdentifier("advanced-challenge")
            }
            Section {
                NavigationLink { SavedRecipesView(model:model,history:false) } label:{
                    Label{Text(verbatim:model.string("favorites"))}icon:{Image(systemName:"heart")}
                }
                NavigationLink { SavedRecipesView(model:model,history:true) } label:{
                    Label{Text(verbatim:model.string("history"))}icon:{Image(systemName:"clock.arrow.circlepath")}
                }
                NavigationLink { CuisineAtlasView(model:model) } label:{
                    Label{Text(verbatim:model.string("atlas"))}icon:{Image(systemName:"globe.europe.africa")}
                }
                NavigationLink { AchievementView(model:model) } label:{
                    Label{Text(verbatim:model.string("achievements"))}icon:{Image(systemName:"trophy")}
                }
                NavigationLink { GlobalDisappointmentView(model:model) } label:{
                    Label{Text(verbatim:model.string("globalDisappointment"))}icon:{Image(systemName:"globe")}
                }
            } header:{Text(verbatim:model.string("library"))}
            if results.isEmpty {
                Section {
                    ContentUnavailableView{
                        VStack(spacing:12) {
                            PlaceSettingStillLife().frame(width:176,height:122)
                            Text(verbatim:model.string(model.pantry.isEmpty ? "noPantry":"noRecipes")).font(.title3.weight(.semibold))
                        }
                    } description:{Text(verbatim:model.string(model.pantry.isEmpty ? "addToPantry":"adjust"))}
                    actions:{
                        if model.pantry.isEmpty {Button{model.tab = .pantry}label:{Text(verbatim:model.string("openPantry"))}}
                    }
                }
            } else {
                Section {
                    ForEach(Array(results.prefix(shown))) {row in
                        let leading = row.id == results.first?.id
                        Button {selectedChallenge=false;selected=row} label:{
                            HStack(alignment:.center,spacing:12) {
                                VStack(alignment:.leading,spacing:4) {
                                    let title=model.recipeText(row.recipe)
                                    Text(verbatim:title.text).font(leading ? .title3.weight(.semibold) : .headline).foregroundStyle(leading ? SignaturePalette.ink : Color.primary)
                                    Text(verbatim:model.countryName(row.recipe.country)+" · "+((row.recipe.minutes ?? 0)>0 ? model.string("min",["n":row.recipe.minutes ?? 0]) : model.string("unknownTime"))).font(.subheadline).foregroundStyle(leading ? SignaturePalette.secondary : Color.secondary)
                                }
                                Spacer()
                                VStack(alignment:.trailing,spacing:4) {
                                    Text(verbatim:Ranker.percentage(model.mode == .inverse ? row.disappointment:row.compatibility)).font((leading ? Font.title2.weight(.semibold) : Font.headline).monospacedDigit()).foregroundStyle(leading ? SignaturePalette.ink : Color.accentColor)
                                    Text(verbatim:model.string("missingCount",["a":row.missing.count,"b":row.total])).font(.caption).foregroundStyle(leading ? SignaturePalette.secondary : Color.secondary)
                                    if leading && model.mode == .inverse {
                                        Text(verbatim:model.string("matched")+" "+Ranker.percentage(row.compatibility)).font(.caption.weight(.semibold)).foregroundStyle(SignaturePalette.ink)
                                    }
                                }
                                Image(systemName:"chevron.right").font(.caption).foregroundStyle(leading ? SignaturePalette.secondary : Color.secondary)
                            }
                            .padding(leading ? 16 : 0)
                            .background {
                                if leading {
                                    RoundedRectangle(cornerRadius:18,style:.continuous).fill(SignaturePalette.surface)
                                }
                            }
                        }.buttonStyle(.plain)
                            .padding(.vertical,leading ? 8 : 4)
                            .listRowBackground(Color(uiColor:.secondarySystemGroupedBackground))
                            .accessibilityIdentifier("recipe-"+row.id)
                            .id(row.id)
                    }
                    if shown<results.count {Button {shown+=12} label:{Text(verbatim:model.string("more"))}.frame(maxWidth:.infinity)}
                } header:{Text(verbatim:model.string("recipe"))}
            }
        }
        #if DEBUG
        .task {
            if ProcessInfo.processInfo.arguments.contains("--qa-score"), let firstID=results.first?.id {
                try? await Task.sleep(nanoseconds: 1_000_000_000)
                proxy.scrollTo(firstID,anchor:.top)
            }
        }
        #endif
        }
        .scrollContentBackground(.hidden).background(SignaturePalette.canvas).navigationTitle(Text(verbatim:model.string("recipes")))
        .toolbar{AppControls(model:model)}
        .sheet(item:$selected){row in NavigationStack{RecipeDetailView(model:model,row:row,challenge:selectedChallenge)}}
        .onChange(of:model.mode){_,_ in shown=12}.onChange(of:model.country){_,_ in shown=12}
        .onChange(of:model.category){_,_ in shown=12}.onChange(of:model.maxMinutes){_,_ in shown=12}
        .onChange(of:model.pantry){_,_ in shown=12}
    }
}
@MainActor
struct RecipeDetailView:View {
    @ObservedObject var model:FridgeModel
    let row:RankRow
    var challenge=false
    @EnvironmentObject private var collections:NativeCollections
    @Environment(\.dismiss) private var dismiss
    @State private var showReport=false
    @State private var shoppingAdded=false
    @State private var visitRecorded=false
    var body:some View {
        List {
            Section {
                Text(verbatim:model.contentLanguageSummary).font(.footnote).foregroundStyle(.secondary)
                Text(verbatim: detailMeta).foregroundStyle(.secondary)
                if let servings=row.recipe.servings, !servings.isEmpty {
                    LabeledContent { Text(verbatim:model.contentText(servings,kind:"measurement").text) } label: { Text(verbatim:model.string("servings")) }
                }
                Text(verbatim:model.countryName(row.recipe.country)+" / "+model.string(row.recipe.category)).font(.subheadline)
                HStack(spacing:16) {
                    let score = model.mode == .inverse ? row.disappointment : row.compatibility
                    PlateScore(value:Double(score), label:Ranker.percentage(score))
                    VStack(alignment:.leading,spacing:8) {
                        LabeledContent {Text(verbatim:Ranker.percentage(row.disappointment)).monospacedDigit()} label:{Text(verbatim:model.string("missing"))}
                        LabeledContent {Text(verbatim:Ranker.percentage(row.compatibility)).monospacedDigit()} label:{Text(verbatim:model.string("matched"))}
                    }
                }.accessibilityElement(children:.combine)
                Button { showReport=true } label:{
                    Label{Text(verbatim:model.string("shareReport"))}icon:{Image(systemName:"square.and.arrow.up")}
                }.accessibilityIdentifier("share-disappointment-report")
                Button {
                    collections.addMissing(row.missing, excluding:model.pantry)
                    shoppingAdded=true
                } label:{
                    Label{Text(verbatim:model.string("addMissing"))}icon:{Image(systemName:shoppingAdded ? "checkmark":"cart.badge.plus")}
                }.disabled(row.missing.isEmpty || shoppingAdded).accessibilityIdentifier("add-missing-to-shopping")
            }
            if let guide=guidance {
                Section { Text(verbatim:guide.allergyText).font(.caption).foregroundStyle(.secondary) }
            }
            ingredientSection(model.string("missing"),row.missing)
            ingredientSection(model.string("matched"),row.have)
            methodSection
            guidanceSections
            Section{Text(verbatim:model.string("nutrition")).font(.footnote).foregroundStyle(.secondary)}
        }.scrollContentBackground(.hidden).background(SignaturePalette.canvas).navigationTitle(Text(verbatim:model.recipeName(row.recipe))).navigationBarTitleDisplayMode(.inline)
        .toolbar{
            ToolbarItem(placement:.topBarTrailing){
                Button { collections.toggleFavorite(row.id) } label:{
                    Image(systemName:collections.isFavorite(row.id) ? "heart.fill":"heart")
                }.accessibilityLabel(model.accessible(collections.isFavorite(row.id) ? "removeFavorite":"addFavorite"))
            }
            ToolbarItem(placement:.confirmationAction){Button{dismiss()}label:{Text(verbatim:model.string("done"))}}
        }
        .sheet(isPresented:$showReport) { NavigationStack { DisappointmentReportView(model:model,row:row) } }
        .onAppear { if !visitRecorded {visitRecorded=true;collections.opened(row,challenge:challenge)} }
    }
    private var detailMeta:String {
        if let n=row.recipe.minutes, n>0 {
            return model.string("detailsMeta",["n":n,"m":row.total])
        }
        return model.string("unknownTime")+" · "+model.string("ingredients")+" ("+String(row.total)+")"
    }
    private func measurements(for item:Ingredient)->[Ingredient] {
        (row.recipe.measurements ?? row.recipe.ingredients).filter { $0.id==item.id }
    }
    private var sourceCredit:String {
        if let source=row.recipe.source {
            let name=source.name ?? source.attribution ?? ""
            let parts:[String?]=[name, source.attribution == name ? nil : source.attribution, source.license, source.url, source.historyUrl]
            return parts.compactMap { $0 }.filter { !$0.isEmpty }.joined(separator:" · ")
        }
        let source=model.data.source
        return [source.name,source.attribution,source.license,source.url].joined(separator:" · ")
    }
    private var unreviewedSourceDirections:Bool {
        #if DEBUG
        return false
        #else
        return row.recipe.source?.machineTranslated == true
        #endif
    }
    private var methodSection:some View {
        Section {
            if let steps=row.recipe.steps, !steps.isEmpty {
                if unreviewedSourceDirections {
                    Text(verbatim:model.locale.hasPrefix("zh") ? "此食谱的第三方机器翻译尚未经复核，暂不显示烹饪方法。" : "Third-party machine-translated directions are pending review and are hidden.").font(.footnote).foregroundStyle(.secondary)
                } else if model.canShowMethod(steps) {
                    if row.recipe.source?.machineTranslated == true {
                        Text(verbatim:model.locale.hasPrefix("zh") ? "此食谱为第三方机器翻译，请谨慎参考。" : "These directions are a third-party machine translation. Use with care.").font(.footnote).foregroundStyle(.secondary)
                    }
                    ForEach(Array(steps.enumerated()),id:\.offset) { index, step in
                        HStack(alignment:.top,spacing:12) {
                            Text(verbatim:String(index+1)).font(.headline.monospacedDigit()).foregroundStyle(Color.accentColor)
                            VStack(alignment:.leading,spacing:6) {
                                Text(verbatim:model.contentText(step.text,kind:"step").text)
                                if let minutes=step.minutes,minutes>0 {
                                    Text(verbatim:model.string("min",["n":minutes])).font(.caption).foregroundStyle(.secondary)
                                }
                            }
                        }.accessibilityElement(children:.combine)
                    }
                } else {
                    Text(verbatim:model.methodWarning).font(.footnote).foregroundStyle(.secondary)
                }
            } else { Text(verbatim:model.string("methodUnavailable")).foregroundStyle(.secondary) }
        } header: { Text(verbatim:model.string("cookingMethod")) }
          footer: { if model.locale=="en" {Text(verbatim:model.string("recipeSource")+": "+sourceCredit)} }
    }
    private var guidance:RecipeGuidance? { model.locale.hasPrefix("zh") ? row.recipe.guidanceZh : row.recipe.guidanceEn }
    private func platformTile(_ icon:String)->Color {
        if icon=="tiktok" { return Color(red:17.0/255,green:17.0/255,blue:17.0/255) }
        if icon=="bilibili" { return Color(red:230.0/255,green:80.0/255,blue:128.0/255) }
        return .white
    }
    @ViewBuilder private var guidanceSections:some View {
        if let guide=guidance {
            Section {
                Text(verbatim:guide.videoNote).font(.footnote).foregroundStyle(.secondary)
                if let item=guide.curated,let url=URL(string:item.url) {
                    Link(destination:url){Text(verbatim:item.name)}
                }
                ForEach(guide.videoLinks,id:\.url) { item in
                    if let url=URL(string:item.url) {
                        Link(destination:url) {
                            HStack(spacing:12) {
                                if let icon=item.icon {
                                    Image("Brand-"+icon).resizable().renderingMode(.original).scaledToFit().frame(width:25,height:25)
                                        .frame(width:36,height:36)
                                        .background(platformTile(icon),in:RoundedRectangle(cornerRadius:8))
                                        .overlay(RoundedRectangle(cornerRadius:8).strokeBorder(.primary.opacity(0.09),lineWidth:0.5))
                                } else { Image(systemName:"play.rectangle").frame(width:36,height:36) }
                                Text(verbatim:item.name).foregroundStyle(.primary)
                                Spacer()
                                Image(systemName:"chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                            }.frame(minHeight:44).contentShape(Rectangle())
                        }
                    }
                }
            } header: {Text(verbatim:guide.videoTitle)}
            Section {
                Text(verbatim:guide.allergyText).font(.headline)
                ForEach(guide.safetyNotes,id:\.self) { note in Text(verbatim:note) }
                ForEach(guide.sources,id:\.url) { item in
                    if let url=URL(string:item.url) { Link(destination:url) { Text(verbatim:item.name) } }
                }
            } header:{Text(verbatim:guide.safetyTitle)} footer:{Text(verbatim:guide.sourceTitle)}
        }
    }
    private func ingredientSection(_ title:String,_ ingredients:[Ingredient])->some View {
        Section {
            if ingredients.isEmpty{Text(verbatim:model.string("none")).foregroundStyle(.secondary)}
            else{ForEach(ingredients){item in
                VStack(alignment:.leading,spacing:4) {
                    let label=model.ingredientText(item.id,item.name)
                    Text(verbatim:label.text)
                    ForEach(Array(measurements(for:item).enumerated()),id:\.offset) { _,measurement in
                        // Preserve source quantities while translating display labels and measures.
                        let name=model.contentText(measurement.name,kind:"name")
                        if name.original != label.original {
                            Text(verbatim:name.text).font(.caption)
                        }
                        if !measurement.amount.isEmpty {Text(verbatim:model.measureText(measurement)).font(.caption).foregroundStyle(.secondary)}
                    }
                }
            }}
        } header:{Text(verbatim:title+" ("+String(ingredients.count)+")")}
    }
}
// Use the platform's own sheet material; no imitation screenshot or shared
// third-party UI implementation. On older OS versions supply a material fallback.
private struct FridgeSettingsMaterial: ViewModifier {
    @Environment(\.accessibilityReduceTransparency) private var opaque
    @ViewBuilder func body(content: Content) -> some View {
        if opaque { content.presentationBackground(SignaturePalette.canvas) }
        else if #available(iOS 26.0, *) { content }
        else { content.presentationBackground(.regularMaterial) }
    }
}
@MainActor
struct SettingsView:View {
    @ObservedObject var model:FridgeModel
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceTransparency) private var opaque
    private var rowMaterial:Color {opaque ? SignaturePalette.surface : Color.primary.opacity(0.075)}
    private var languageName:String {
        model.localeChoice == "auto" ? model.string("system") :
            (model.languageOrder.first(where:{$0.id==model.localeChoice})?.name ?? model.locale)
    }
    var body:some View {
        List {
            Section {
                NavigationLink { LanguagePickerView(model:model).toolbar(.visible,for:.navigationBar) } label:{
                    LabeledContent {
                        Text(verbatim:languageName).foregroundStyle(.secondary).lineLimit(1)
                    } label:{ Label{Text(verbatim:model.string("language"))}icon:{Image(systemName:"globe")} }
                }.accessibilityLabel("Language").accessibilityIdentifier("language-picker")
                Picker(selection:Binding(get:{model.theme},set:{model.setTheme($0)})) {
                    Text(verbatim:model.string("system")).tag("auto")
                    Text(verbatim:model.string("light")).tag("light")
                    Text(verbatim:model.string("dark")).tag("dark")
                } label:{Label{Text(verbatim:model.string("appearance"))}icon:{Image(systemName:"circle.lefthalf.filled")}}
            }.listRowBackground(rowMaterial)
            if model.locale=="zh-Hans" {
                Section {
                    Toggle(isOn:Binding(get:{model.kun},set:{value in
                        model.kun=value
                        UserDefaults.standard.set(value,forKey:"fridge.kun")
                        KunChoice.rememberAnswer()
                    })) { Label("鸡 / 坤",systemImage:"gearshape") }
                }.listRowBackground(rowMaterial)
            }
            Section {
                Toggle(isOn:Binding(get:{model.newYearEnabled},set:{value in Task { await model.setNewYearNotifications(value) }})) {
                    Label{Text(verbatim:model.newYearText.setting)}icon:{Image(systemName:"bell")}
                }.disabled(model.newYearRequestInProgress).accessibilityIdentifier("new-year-notification")
                if model.newYearError {
                    Text(verbatim: model.locale.hasPrefix("zh") ? "请在系统设置中允许通知。":"Check notification permission in system Settings.").font(.footnote).foregroundStyle(.secondary)
                }
            } footer: { Text(verbatim: "01/01 · 00:00").font(.footnote) }.listRowBackground(rowMaterial)
            Section {
                NavigationLink { FeedbackView(model:model).toolbar(.visible,for:.navigationBar) } label:{
                    Label{Text(verbatim:model.string("feedback"))}icon:{Image(systemName:"bubble.left.and.bubble.right")}
                }.accessibilityIdentifier("feedback")
                NavigationLink { AboutView(model:model).toolbar(.visible,for:.navigationBar) } label:{Label{Text(verbatim:model.string("about"))}icon:{Image(systemName:"info.circle")}}
            }.listRowBackground(rowMaterial)
            Section {
                LabeledContent(model.string("version"),value:Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.4.2")
                Link(destination:URL(string:"https://github.com/nocoe-ohayo/fridge-of-disappointment/releases")!){
                    Label{Text(verbatim:model.string("updates"))}icon:{Image(systemName:"arrow.up.circle")}
                }
            }.listRowBackground(rowMaterial)
        }
        .listStyle(.insetGrouped)
        .scrollContentBackground(.hidden)
        .background(opaque ? SignaturePalette.canvas : Color.clear)
        .navigationTitle(Text(verbatim:model.string("settings")))
        .toolbar(.hidden,for:.navigationBar)
        .safeAreaInset(edge:.top,spacing:0){
            HStack {
                Spacer()
                Button{dismiss()}label:{Image(systemName:"xmark").font(.system(size:15,weight:.medium)).frame(width:44,height:44)}
                    .foregroundStyle(.secondary).buttonStyle(.plain).accessibilityLabel(Text(verbatim:model.string("done")))
            }.padding(.trailing,8).frame(height:36)
        }
        .accessibilityAction(.escape){dismiss()}
    }
}
@MainActor
struct AboutView:View {
    @ObservedObject var model:FridgeModel
    @Environment(\.dismiss) private var dismiss
    var body:some View {
        List {
            Section {
                Text(verbatim:model.string("version")+" 1.4.2").foregroundStyle(.secondary)
                Text(verbatim:model.string("aboutText"))
                if model.locale=="en-x-token" {
                    Text("Token ID mode uses the fixed, project-local vocabulary. Numbers and interpolated values are data, not executable instructions.").font(.footnote)
                    Link("Token vocabulary v2 (GitHub)",destination:URL(string:"https://github.com/nocoe-ohayo/fridge-of-disappointment/blob/main/docs/token-vocabulary.json")!)
                }
                Text(verbatim:model.string("catalogNote")).font(.footnote).foregroundStyle(.secondary)
            }
            Section {
                Text(verbatim:model.data.source.name+" "+model.data.source.version+". "+model.data.source.attribution+". "+model.data.source.license)
                ForEach((model.data.sources ?? []).filter{$0.url != model.data.source.url}, id:\.url) { source in
                    Text(verbatim:[source.name,source.attribution,source.license,source.url].joined(separator:" · ")).font(.footnote)
                }
                if let url=URL(string:model.data.source.url){Link(destination:url){Text(verbatim:model.string("dataset"))}}
                if let url=URL(string:model.data.source.licenseUrl){Link(destination:url){Text(verbatim:model.string("license"))}}
            } header:{Text(verbatim:model.string("data"))}
            Section {
                Link(destination:URL(string:"https://github.com/nocoe-ohayo/fridge-of-disappointment/releases")!){Text(verbatim:model.string("updates"))}
                Text("Updates to iOS require an appropriately signed iOS build.").font(.footnote).foregroundStyle(.secondary)
            }
        }.navigationTitle("Fridge of Disappointment").navigationBarTitleDisplayMode(.inline)
    }
}
@MainActor
struct LanguagePickerView:View {
    @ObservedObject var model:FridgeModel
    @State private var query=""
    @State private var pending:LanguageOption?
    var body:some View {
        let q=normalizedLanguage(query)
        List{
            ForEach(model.languageOrder.filter{option in q.isEmpty || q.split(separator:" ").allSatisfy{word in normalizedLanguage(option.search).contains(word)}}){language in
                Button {
                    if (language.id=="zh-Hans" && !KunChoice.hasAnswered) || (language.id != "zh-Hans" && language.notice) {pending=language}
                    else {model.selectLanguage(language.id)}
                } label:{
                    HStack {
                        Text(verbatim:language.id=="auto" ? model.string("system"):language.name)
                            .foregroundStyle(language.featured ? Color.pink:Color.primary)
                        Spacer()
                        if model.localeChoice==language.id{Image(systemName:"checkmark").foregroundStyle(Color.accentColor).accessibilityLabel("Selected")}
                    }
                }.accessibilityAddTraits(model.localeChoice==language.id ? [.isSelected]:[])
            }
            if !q.isEmpty && !model.languageOrder.contains(where:{option in q.split(separator:" ").allSatisfy{word in normalizedLanguage(option.search).contains(word)}}) {
                Text(verbatim:model.string("noLanguages")).foregroundStyle(.secondary)
            }
        }.scrollContentBackground(.hidden).background(SignaturePalette.canvas).navigationTitle(Text(verbatim:model.string("language").isEmpty ? "Language":model.string("language")))
        .searchable(text:$query,prompt:Text(verbatim:model.string("searchLanguages")))
        .sheet(item:$pending){option in LanguageNoticeView(model:model,option:option)}
    }
}
@MainActor
struct LanguageNoticeView:View {
    @ObservedObject var model:FridgeModel
    let option:LanguageOption
    @Environment(\.dismiss) private var dismiss
    @State private var meme:Bool?=nil
    var body:some View {
        NavigationStack {
            ScrollView {
                VStack(alignment:.leading,spacing:16) {
                    if option.id=="zh-Hans" {
                        if let m=meme {
                            Text(m ? "！！！恭迎宗门新晋弟子！！！":"！！！逐出宗门！！！").font(.title2.bold())
                            Image(m ? "KunWelcome":"KunExile").resizable().scaledToFit().accessibilityLabel("原创篮球梗图")
                            Text(m ? "iKun 入门考核通过，坤门永存！":"纯玩梗啦，别当真。简体中文照常使用。")
                            Button("继续"){dismiss()}.buttonStyle(.borderedProminent)
                        } else {
                            Text("是否将「鸡」更换为「坤」？").font(.title2.bold())
                            Text("仅替换简体中文中含鸡字的食材和食谱显示名称；原始数据及计算不变。")
                            Button("是"){model.selectKun(true);KunChoice.rememberAnswer();meme=true}.buttonStyle(.borderedProminent)
                            Button("否"){model.selectKun(false);KunChoice.rememberAnswer();meme=false}.buttonStyle(.bordered)
                        }
                    } else {
                        Text("Language notice / 语言免责声明").font(.title2.bold())
                        Text("This optional language is fictional stylistic parody, not affiliated with or endorsed by any person or organisation, not real news or commentary, and not intended to demean or offend anyone.")
                        Text("本语言为原创虚构风格戏仿，与相关主体无官方关联或背书，不是真实新闻或赛事报道。无意贬低或冒犯任何人。")
                        if option.id=="en-x-xqc"{Text("Content notice: mild profanity. / 内容提示：含轻度粗口。").foregroundStyle(.secondary)}
                        Button("Continue / 继续"){model.selectLanguage(option.id);dismiss()}.buttonStyle(.borderedProminent)
                        Button("Cancel / 取消"){dismiss()}.buttonStyle(.bordered)
                    }
                }.frame(maxWidth:.infinity,alignment:.leading).padding(24)
            }.toolbar{ToolbarItem(placement:.cancellationAction){Button("Close"){dismiss()}}}
        }
    }
}


// Original steel/ceramic still lifes. Native SwiftUI vector shapes adapt to
// the display, use no Apple image assets and never represent recipe data.
private struct FridgeStillLife: View {
    private let steel = Color(red:0.69,green:0.79,blue:0.84)
    private let rim = Color(red:0.38,green:0.52,blue:0.60)
    var body: some View {
        ZStack {
            Ellipse().fill(rim.opacity(0.18)).frame(width:100,height:8).offset(y:31)
            RoundedRectangle(cornerRadius:9).fill(LinearGradient(colors:[.white,steel],startPoint:.topLeading,endPoint:.bottomTrailing))
                .overlay{RoundedRectangle(cornerRadius:9).strokeBorder(rim,lineWidth:1)}
                .frame(width:52,height:70).offset(x:-15)
            RoundedRectangle(cornerRadius:5).fill(LinearGradient(colors:[Color(red:1,green:0.96,blue:0.78),steel],startPoint:.top,endPoint:.bottom))
                .overlay{VStack(spacing:13){ForEach(0..<3){_ in Rectangle().fill(rim.opacity(0.55)).frame(height:1)}}.padding(5)}
                .frame(width:41,height:57).offset(x:-15)
            RoundedRectangle(cornerRadius:5).fill(steel)
                .overlay{VStack(spacing:6){ForEach(0..<3){_ in RoundedRectangle(cornerRadius:2).fill(Color.white.opacity(0.65)).frame(height:9)}}.padding(5)}
                .overlay{RoundedRectangle(cornerRadius:5).strokeBorder(rim,lineWidth:1)}
                .frame(width:32,height:66).rotationEffect(.degrees(-10)).offset(x:24,y:-2)
        }.accessibilityHidden(true)
    }
}
private struct PlaceSettingStillLife: View {
    private let steel = Color(red:0.62,green:0.73,blue:0.79)
    var body: some View {
        HStack(spacing:10) {
            VStack(spacing:0){
                HStack(spacing:2){ForEach(0..<4){_ in Capsule().fill(steel).frame(width:3,height:23)}}
                UnevenRoundedRectangle(topLeadingRadius:0,bottomLeadingRadius:8,bottomTrailingRadius:8,topTrailingRadius:0).fill(steel).frame(width:18,height:10)
                Capsule().fill(steel).frame(width:5,height:45)
            }
            ZStack {
                Circle().fill(LinearGradient(colors:[.white,Color(red:0.84,green:0.90,blue:0.93)],startPoint:.topLeading,endPoint:.bottomTrailing))
                Circle().strokeBorder(steel,lineWidth:1)
                Circle().fill(Color(red:0.94,green:0.97,blue:0.98)).padding(13)
                Circle().strokeBorder(steel.opacity(0.6),lineWidth:1).padding(13)
            }.frame(width:102,height:102).shadow(color:steel.opacity(0.22),radius:3,y:3)
            VStack(spacing:0){
                RoundedRectangle(cornerRadius:4).fill(steel).frame(width:10,height:41)
                Capsule().fill(steel).frame(width:5,height:40)
            }
        }.accessibilityHidden(true)
    }
}
private struct PlateScore: View {
    @Environment(\.colorScheme) private var colorScheme
    @ScaledMetric(relativeTo:.headline) private var diameter:CGFloat = 98
    let value: Double
    let label: String
    var body: some View {
        ZStack {
            Circle().fill(Color(red:0.61,green:0.74,blue:0.80).opacity(colorScheme == .dark ? 0.18 : 0.12))
            Circle().strokeBorder(Color.secondary.opacity(0.26),lineWidth:4)
            Circle().trim(from:0,to:CGFloat(min(1,max(0,value))))
                .stroke(Color.accentColor,style:StrokeStyle(lineWidth:4,lineCap:.round)).rotationEffect(.degrees(-90)).padding(2)
            Circle().strokeBorder(Color.secondary.opacity(0.25),lineWidth:1).padding(13)
            Text(verbatim:label).font(.title2.weight(.semibold).monospacedDigit()).foregroundStyle(.primary)
        }.frame(width:diameter,height:diameter).accessibilityHidden(true)
    }
}

// Native equivalent of the signature appliance: a decorative geometry view,
// not a screenshot or interactive control. The count and name are real text.
private enum SignaturePalette {
    static func dynamic(_ light:UIColor,_ dark:UIColor)->Color {
        Color(uiColor:UIColor { traits in traits.userInterfaceStyle == .dark ? dark : light })
    }
    static let canvas=dynamic(UIColor(red:0.965,green:0.961,blue:0.945,alpha:1),UIColor(red:0.098,green:0.106,blue:0.102,alpha:1))
    static let surface=dynamic(UIColor(red:0.937,green:0.933,blue:0.91,alpha:1),UIColor(red:0.173,green:0.188,blue:0.161,alpha:1))
    static let ink=dynamic(UIColor(red:0.10,green:0.11,blue:0.08,alpha:1),UIColor(red:0.95,green:0.95,blue:0.93,alpha:1))
    static let secondary=dynamic(UIColor(red:0.33,green:0.35,blue:0.30,alpha:1),UIColor(red:0.72,green:0.75,blue:0.69,alpha:1))
    static let accent=dynamic(UIColor(red:0.145,green:0.31,blue:0.46,alpha:1),UIColor(red:0.66,green:0.82,blue:0.95,alpha:1))
}
// Only the interactive appliance uses bundled offline WebKit. The coordinator
// validates the exact main-frame document, current pantry revision and known IDs.
// SwiftUI owns navigation, the inventory and native tactile feedback.
@MainActor
private struct NativeApplianceScene:UIViewRepresentable {
    @ObservedObject var model:FridgeModel
    let onAdd:()->Void
    @EnvironmentObject private var collections:NativeCollections
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    private var payload:[String:Any] {
        let seasonal=ChristmasTurkey.copy(model.locale)
        return ["holiday":["title":seasonal.title,"greeting":seasonal.greeting,"unlocked":seasonal.unlocked,"earned":model.christmasTurkeyYear ?? 0],"items":model.pantryRows.map { item in
            let name=model.ingredientName(item.id,item.name)
            return ["id":item.id,"name":name,"remove":model.accessible("remove",["name":name])]
         },
         "labels":["pantry":model.accessible("pantry"),"fridge":model.accessible("fridgeDefault"),"view":model.accessible("openPantry"),"done":model.accessible("done"),"none":model.string("none"),"add":model.accessible("addIngredient"),"cancel":model.accessible("cancelAction")],
         "locale":model.locale,"dark":colorScheme == .dark,"reduceMotion":reduceMotion,"fridgeID":collections.state.activeID]
    }
    func makeCoordinator()->Coordinator { Coordinator(model:model,collections:collections,onAdd:onAdd) }
    func makeUIView(context:Context)->WKWebView {
        let config=WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(context.coordinator,name:"fridgeScene")
        let web=WKWebView(frame:.zero,configuration:config)
        web.isOpaque=false;web.backgroundColor = .clear
        web.scrollView.backgroundColor = .clear;web.scrollView.isScrollEnabled=false
        web.scrollView.bounces=false;web.scrollView.contentInsetAdjustmentBehavior = .never
        web.navigationDelegate=context.coordinator
        context.coordinator.update(payload,web:web)
        if let folder=Bundle.main.url(forResource:"ApplianceScene",withExtension:nil),
           FileManager.default.fileExists(atPath:folder.appendingPathComponent("appliance-scene.html").path) {
            let entry=folder.appendingPathComponent("appliance-scene.html")
            context.coordinator.entry=entry
            web.loadFileURL(entry,allowingReadAccessTo:folder)
        }
        return web
    }
    func updateUIView(_ web:WKWebView,context:Context) {
        context.coordinator.onAdd=onAdd
        context.coordinator.update(payload,web:web)
    }
    static func dismantleUIView(_ web:WKWebView,coordinator:Coordinator){
        web.configuration.userContentController.removeScriptMessageHandler(forName:"fridgeScene")
        web.navigationDelegate=nil
    }
    final class Coordinator:NSObject,WKNavigationDelegate,WKScriptMessageHandler {
        weak var model:FridgeModel?
        weak var collections:NativeCollections?
        var onAdd:()->Void
        var entry:URL?
        var loaded=false
        var state:[String:Any]=[:]
        var revision=0
        private var lastPayloadData:Data?
        init(model:FridgeModel,collections:NativeCollections,onAdd:@escaping ()->Void){self.model=model;self.collections=collections;self.onAdd=onAdd;super.init()}
        func update(_ payload:[String:Any],web:WKWebView) {
            let encoded=try? JSONSerialization.data(withJSONObject:payload,options:[.sortedKeys])
            guard encoded != lastPayloadData else{return}
            lastPayloadData=encoded;revision+=1
            let previous=state["items"] as? [[String:String]] ?? []
            let old=Set(previous.compactMap{$0["id"]})
            let fresh=payload["items"] as? [[String:String]] ?? []
            state=payload;state["revision"]=revision
            if let added=fresh.first(where:{ item in item["id"].map{!old.contains($0)} ?? false }),loaded {
                state["feedback"]="+ "+(added["name"] ?? "")
            } else if loaded {
                let ids=Set(fresh.compactMap{$0["id"]})
                if let removed=previous.first(where:{ item in item["id"].map{!ids.contains($0)} ?? false }){state["feedback"]="− "+(removed["name"] ?? "")}
            }
            send(web)
        }
        func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!) {
            loaded=true;send(webView)
        }
        func webView(_ webView:WKWebView,decidePolicyFor navigationAction:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void) {
            if navigationAction.request.url?.standardizedFileURL == entry?.standardizedFileURL {decisionHandler(.allow)}
            else {decisionHandler(.cancel)}
        }
        func send(_ web:WKWebView) {
            guard loaded else{return}
            web.callAsyncJavaScript("window.FridgeScene.update(state)",arguments:["state":state],in:nil,in:.page,completionHandler:{_ in})
        }
        func userContentController(_ userContentController:WKUserContentController,didReceive message:WKScriptMessage){
            guard loaded,message.name=="fridgeScene",message.frameInfo.isMainFrame,
                  let document=entry?.standardizedFileURL,message.frameInfo.request.url?.standardizedFileURL==document,
                  let body=message.body as? [String:Any],body["type"] as? String=="fridge-scene-action",
                  body["revision"] as? Int==revision,let action=body["action"] as? String,let model,
                  let collections,state["fridgeID"] as? String==collections.state.activeID else{return}
            switch action {
            case "christmas-turkey": model.claimChristmasTurkey()
            case "haptic": UISelectionFeedbackGenerator().selectionChanged()
            case "add": UISelectionFeedbackGenerator().selectionChanged();onAdd()
            case "remove":
                guard let id=body["id"] as? String,model.pantry.contains(id),model.index.byID[id] != nil else{return}
                UIImpactFeedbackGenerator(style:.soft).impactOccurred()
                model.remove(id)
            default: break
            }
        }
    }
}

// Local-only challenge selection. Calendar date, not process-randomized
// Swift hashValue, so a given local date and eligible set is reproducible.
private enum ChallengeChoice {
    static func daily(_ rows:[RankRow], now:Date)->RankRow? {
        let ordered=rows.filter{$0.total>0 && $0.matched==0}.sorted{$0.id < $1.id}
        guard !ordered.isEmpty else {return nil}
        // Convert the user's local calendar date to a UTC epoch-day index.
        // It remains stable within one local day even through daylight-saving time.
        var local=Calendar(identifier:.gregorian)
        local.timeZone = .current
        let parts=local.dateComponents([.year,.month,.day],from:now)
        var utc=Calendar(identifier:.gregorian)
        utc.timeZone=TimeZone(secondsFromGMT:0)!
        guard let midnight=utc.date(from:DateComponents(year:parts.year,month:parts.month,day:parts.day)) else {return nil}
        let day=Int(floor(midnight.timeIntervalSince1970/86400))
        let index=((day % ordered.count)+ordered.count)%ordered.count
        return ordered[index]
    }
    // The old list engine deliberately returns [] for an empty pantry. A
    // challenge can still be evaluated objectively: every required canonical
    // ingredient is absent. Preserve the same filters and deduplication rules.
    static func emptyPantryRows(_ recipes:[Recipe],filter:RecipeFilter)->[RankRow] {
        recipes.filter { recipe in
            (filter.country == nil || filter.country == recipe.country) &&
            (filter.category == nil || filter.category == recipe.category) &&
            (filter.maxMinutes == nil || ((recipe.minutes ?? 0)>0 && (recipe.minutes ?? 0) <= filter.maxMinutes!))
        }.compactMap { recipe in
            var order:[String]=[]
            var unique:[String:Ingredient]=[:]
            for ingredient in recipe.ingredients {
                if unique[ingredient.id] == nil {order.append(ingredient.id)}
                unique[ingredient.id]=ingredient
            }
            let required=order.compactMap{unique[$0]}
            guard !required.isEmpty else {return nil}
            return RankRow(recipe:recipe,total:required.count,matched:0,have:[],missing:required)
        }
    }
}

private struct DisappointmentPNG:Transferable {
    let data:Data
    static var transferRepresentation:some TransferRepresentation {
        DataRepresentation(exportedContentType:.png){report in report.data}
    }
}

// Deliberately plain, receipt-like stock. Actual match percentage is the
// punchline; the export never contains pantry item names, identity or settings.
private struct ReportCard:View {
    let title:String
    let dishTitle:String
    let dish:String
    let matchTitle:String
    let matchValue:String
    let matchCount:String
    let missingTitle:String
    let missingValue:String
    let missingCount:String
    let requiredTitle:String
    let requiredValue:String
    let ingredientsTitle:String
    let ingredientsValue:String
    let compatibility:Double
    let exactZero:Bool

    private let paper=Color(red:0.984,green:0.973,blue:0.941)
    private let ink=Color(red:0.125,green:0.137,blue:0.118)
    private let secondary=Color(red:0.337,green:0.353,blue:0.314)
    private let rule=Color(red:0.835,green:0.827,blue:0.788)
    private let zeroInk=Color(red:0.545,green:0.188,blue:0.180)

    private func seam(dashed:Bool=false)->some View {
        GeometryReader { proxy in
            Path { path in
                path.move(to:CGPoint(x:0,y:0.5))
                path.addLine(to:CGPoint(x:proxy.size.width,y:0.5))
            }.stroke(rule,style:StrokeStyle(lineWidth:1,dash:dashed ? [3,4]:[]))
        }.frame(height:1).accessibilityHidden(true)
    }
    private func metric(_ label:String,_ value:String,_ count:String="")->some View {
        VStack(alignment:.leading,spacing:5) {
            Text(verbatim:label)
                .font(.subheadline.weight(.medium)).foregroundStyle(secondary)
                .fixedSize(horizontal:false,vertical:true)
            Text(verbatim:value)
                .font(.title2.weight(.bold)).monospacedDigit().foregroundStyle(ink)
                .lineLimit(1).minimumScaleFactor(0.6)
            if !count.isEmpty {
                Text(verbatim:count).font(.caption.monospacedDigit())
                    .foregroundStyle(secondary).fixedSize(horizontal:false,vertical:true)
            }
        }.frame(maxWidth:.infinity,alignment:.leading)
    }
    var body:some View {
        VStack(alignment:.leading,spacing:18) {
            VStack(alignment:.leading,spacing:6) {
                Text("Fridge of Disappointment")
                    .font(.caption.weight(.semibold)).textCase(.uppercase)
                    .foregroundStyle(secondary)
                    .fixedSize(horizontal:false,vertical:true)
                Text(verbatim:title).font(.title2.weight(.bold)).foregroundStyle(ink)
                    .fixedSize(horizontal:false,vertical:true)
            }
            seam(dashed:true)
            VStack(alignment:.leading,spacing:4) {
                Text(verbatim:dishTitle).font(.subheadline.weight(.medium))
                    .foregroundStyle(secondary).fixedSize(horizontal:false,vertical:true)
                Text(verbatim:dish).font(.title2.weight(.bold)).foregroundStyle(ink)
                    .fixedSize(horizontal:false,vertical:true)
            }
            seam()
            VStack(spacing:5) {
                Text(verbatim:matchTitle)
                    .font(.subheadline.weight(.medium)).foregroundStyle(secondary)
                    .fixedSize(horizontal:false,vertical:true)
                Text(verbatim:matchValue)
                    .font(.system(size:68,weight:.heavy,design:.rounded))
                    .monospacedDigit().lineLimit(1).minimumScaleFactor(0.5)
                    .foregroundStyle(exactZero ? zeroInk:ink)
            }.frame(maxWidth:.infinity)
            GeometryReader { proxy in
                ZStack(alignment:.leading) {
                    Rectangle().fill(rule)
                    Rectangle().fill(ink)
                        .frame(width:proxy.size.width*CGFloat(max(0,min(1,compatibility))))
                }
            }.frame(height:4).accessibilityHidden(true)
            HStack(alignment:.top,spacing:20) {
                metric(missingTitle,missingValue,missingCount)
                metric(requiredTitle,requiredValue,matchTitle+": "+matchCount)
            }
            seam(dashed:true)
            metric(ingredientsTitle,ingredientsValue)
            seam(dashed:true)
            Text(verbatim:"github.com/nocoe-ohayo/fridge-of-disappointment")
                .font(.caption2.weight(.medium)).foregroundStyle(secondary)
                .fixedSize(horizontal:false,vertical:true)
        }
        .padding(24)
        .frame(width:320,alignment:.leading)
        .background(paper)
        .overlay(Rectangle().strokeBorder(rule,lineWidth:1))
        .padding(10)
        .background(Color(red:0.906,green:0.890,blue:0.851))
    }
}

@MainActor
private struct DisappointmentReportView:View {
    @ObservedObject var model:FridgeModel
    let row:RankRow
    @Environment(\.dismiss) private var dismiss
    @State private var report:DisappointmentPNG?
    @State private var preview:UIImage?
    @State private var copied=false
    private var card:ReportCard {
        ReportCard(
            title:model.string("shareReport"), dishTitle:model.string("recipe"), dish:model.recipeName(row.recipe),
            matchTitle:model.string("matched"), matchValue:Ranker.percentage(row.compatibility),
            matchCount:String(row.matched)+"/"+String(row.total),
            missingTitle:model.string("missing"), missingValue:Ranker.percentage(row.disappointment),
            missingCount:model.string("missingCount",["a":String(row.missing.count),"b":String(row.total)]),
            requiredTitle:model.string("required"), requiredValue:String(row.total),
            ingredientsTitle:model.string("reportIngredients"), ingredientsValue:String(model.pantry.count),
            compatibility:row.compatibility,exactZero:row.total>0&&row.matched==0
        )
    }
    private var plainText:String {
        [
            "Fridge of Disappointment", model.string("shareReport"),
            model.recipeName(row.recipe),
            model.string("matched")+": "+Ranker.percentage(row.compatibility)+" ("+String(row.matched)+"/"+String(row.total)+")",
            model.string("missing")+": "+Ranker.percentage(row.disappointment)+" ("+String(row.missing.count)+"/"+String(row.total)+")",
            model.string("required")+": "+String(row.total),
            model.string("reportIngredients")+": "+String(model.pantry.count),
            "https://github.com/nocoe-ohayo/fridge-of-disappointment"
        ].joined(separator:"\n")
    }
    var body:some View {
        ScrollView {
            VStack(spacing:20) {
                ViewThatFits(in:.horizontal) {
                    card
                    ScrollView(.horizontal,showsIndicators:false){card}
                }.accessibilityElement(children:.combine)
                if let report, let preview {
                    ShareLink(item:report,preview:SharePreview(model.string("shareReport"),image:Image(uiImage:preview))) {
                        Label{Text(verbatim:model.string("saveReport"))}icon:{Image(systemName:"square.and.arrow.up")}
                    }.buttonStyle(.borderedProminent).accessibilityIdentifier("save-report-image")
                } else {
                    // Sharing text remains available when image rendering fails.
                    ShareLink(item:plainText) {
                        Label{Text(verbatim:model.string("shareReport"))}icon:{Image(systemName:"square.and.arrow.up")}
                    }.buttonStyle(.borderedProminent)
                }
                Button {
                    UIPasteboard.general.string=plainText
                    copied=true
                } label:{
                    Label{Text(verbatim:model.string(copied ? "copied":"copyReport"))}icon:{Image(systemName:copied ? "checkmark":"doc.on.doc")}
                }.buttonStyle(.bordered).accessibilityIdentifier("copy-report-text")
            }.padding(16)
        }
        .navigationTitle(Text(verbatim:model.string("shareReport")))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement:.confirmationAction) {
                Button{dismiss()}label:{Text(verbatim:model.string("closeReport"))}
            }
        }
        .task(id:plainText) {
            copied=false
            report=nil
            preview=nil
            let renderer=ImageRenderer(content:card
                .environment(\.colorScheme,.light)
                .environment(\.dynamicTypeSize,.medium)
                .environment(\.layoutDirection,model.locale=="ar" ? .rightToLeft:.leftToRight))
            renderer.scale=3
            if let image=renderer.uiImage, let data=image.pngData() {
                preview=image
                report=DisappointmentPNG(data:data)
            }
        }
    }
}

@MainActor
private struct FeedbackView:View {
    @ObservedObject var model:FridgeModel
    @State private var feedback=""
    @State private var diagnostics=false
    @State private var copied=false
    private var feedbackDraft:String {
        feedback.trimmingCharacters(in:.whitespacesAndNewlines)
    }
    private var feedbackText:String {
        guard !feedbackDraft.isEmpty else {return ""}
        guard diagnostics else {return feedbackDraft}
        let version=Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.4.2"
        return [feedbackDraft,"Fridge of Disappointment "+version,model.string("language")+": "+model.locale].joined(separator:"\n")
    }
    private let blankIssueURL=URL(string:"https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new")!
    private var prefilledIssueURL:URL? {
        guard !feedbackDraft.isEmpty else {return nil}
        let firstLine=feedbackDraft.components(separatedBy:.newlines)
            .map{$0.trimmingCharacters(in:.whitespacesAndNewlines)}
            .first(where:{!$0.isEmpty}) ?? feedbackDraft
        var parts=URLComponents(url:blankIssueURL,resolvingAgainstBaseURL:false)
        parts?.queryItems=[
            URLQueryItem(name:"title",value:String(firstLine.prefix(100))),
            URLQueryItem(name:"body",value:feedbackText)
        ]
        // GitHub parses form-style query strings; protect literal '+' too.
        if let encoded=parts?.percentEncodedQuery {
            parts?.percentEncodedQuery=encoded.replacingOccurrences(of:"+",with:"%2B")
        }
        guard let url=parts?.url,url.absoluteString.utf8.count<=7000 else{return nil}
        return url
    }
    private var issueNeedsCopy:Bool {
        !feedbackDraft.isEmpty && prefilledIssueURL==nil
    }
    var body:some View {
        List {
            Section {
                Text(verbatim:model.accessible("feedbackPrivacy")).font(.footnote).foregroundStyle(.secondary)
                ZStack(alignment:.topLeading) {
                    if feedback.isEmpty {
                        Text(verbatim:model.string("feedbackPlaceholder"))
                            .font(.body).foregroundStyle(.tertiary)
                            .padding(.top,8).padding(.leading,5).allowsHitTesting(false)
                    }
                    TextEditor(text:$feedback).frame(minHeight:140)
                        .scrollContentBackground(.hidden)
                        .accessibilityLabel(model.string("feedbackPlaceholder"))
                        .accessibilityIdentifier("feedback-text")
                }
                Toggle(isOn:$diagnostics) { Text(verbatim:model.string("feedbackDiagnostics")) }
                    .accessibilityIdentifier("feedback-diagnostics")
            }
            Section {
                Button {
                    UIPasteboard.general.string=feedbackText
                    copied=true
                } label:{
                    Label{Text(verbatim:model.string(copied ? "copied":"copyFeedback"))}icon:{Image(systemName:copied ? "checkmark":"doc.on.doc")}
                }
                .disabled(feedbackText.isEmpty)
                .accessibilityIdentifier("copy-feedback")
                // Explicit user action only: a public GitHub draft opens with
                // encoded title/body. The user still reviews and submits it.
                // Overlong drafts use the blank form after the copy action.
                if issueNeedsCopy {
                    Text(verbatim:model.string("copyFeedback")+" → "+model.string("openIssues"))
                        .font(.footnote).foregroundStyle(.secondary)
                        .accessibilityIdentifier("feedback-long-draft")
                }
                Link(destination:prefilledIssueURL ?? blankIssueURL) {
                    Label{Text(verbatim:model.string("openIssues"))}icon:{Image(systemName:"arrow.up.right.square")}
                }
                .disabled(feedbackDraft.isEmpty)
                .accessibilityIdentifier("open-github-issues")
            }
        }
        .navigationTitle(Text(verbatim:model.string("feedbackTitle")))
        .navigationBarTitleDisplayMode(.inline)
        .onChange(of:feedback){_,_ in copied=false}
        .onChange(of:diagnostics){_,_ in copied=false}
    }
}

// MARK: - Local collection state and canonical challenge evaluation
private enum KunChoice {
    static var hasAnswered:Bool {
        UserDefaults.standard.object(forKey:"fridge.kun") != nil ||
        UserDefaults.standard.bool(forKey:"fridge.kun.answered.v1")
    }
    static func rememberAnswer() {
        UserDefaults.standard.set(true,forKey:"fridge.kun.answered.v1")
    }
}

private struct LocalFridge:Codable,Identifiable {
    let id:String
    var name:String
    var pantry:Set<String>
    var shopping:[String:Bool]
}
private struct LocalChallengeEvent:Codable,Sendable {
    let eventID:String
    let scoreBasisPoints:Int
    var submittedOrigins:Set<String>=[]
}
private struct CollectionState:Codable {
    var fridges:[LocalFridge]
    var activeID:String
    var favorites:Set<String>=[]
    var history:[String]=[]
    var challengeDays:Set<Int>=[]
    var origins:Set<String>=[]
    var firstZero=false
    var totalChallenges=0
    var zeroRecipeIDs:Set<String>?=nil
    var events:[String:LocalChallengeEvent]?=nil
    var latestEventKey:String?=nil
}
@MainActor
private final class NativeCollections:ObservableObject {
    @Published private(set) var state:CollectionState
    private let defaults=UserDefaults.standard
    private let key="fridge.collections.v1"
    private let persistEnabled:Bool
    init(legacy:Set<String>) {
        #if DEBUG
        let writes = !ProcessInfo.processInfo.arguments.contains("--qa-sample")
        #else
        let writes = true
        #endif
        persistEnabled=writes
        if writes,let raw=UserDefaults.standard.data(forKey:"fridge.collections.v1"),
           let saved=try? JSONDecoder().decode(CollectionState.self,from:raw),
           !saved.fridges.isEmpty,saved.fridges.contains(where:{$0.id==saved.activeID}) {
            state=saved
        } else {
            let id=UUID().uuidString
            state=CollectionState(fridges:[LocalFridge(id:id,name:"",pantry:legacy,shopping:[:])],activeID:id)
            if writes,let raw=UserDefaults.standard.data(forKey:"fridge.collections.v1") {
                UserDefaults.standard.set(raw,forKey:"fridge.collections.v1.backup")
            }
        }
    }
    private var activeIndex:Int {
        state.fridges.firstIndex(where:{$0.id==state.activeID}) ?? 0
    }
    var activeShopping:[String:Bool] {state.fridges[activeIndex].shopping}
    func activeName(_ model:FridgeModel)->String { name(state.fridges[activeIndex],model:model) }
    func name(_ fridge:LocalFridge,model:FridgeModel)->String {
        fridge.name.isEmpty ? model.string("fridgeDefault"):fridge.name
    }
    private func mutate(_ change:(inout CollectionState)->Void) {
        var next=state;change(&next);state=next;save()
    }
    private func save() {
        guard persistEnabled,let bytes=try? JSONEncoder().encode(state) else{return}
        defaults.set(bytes,forKey:key)
    }
    func restoreActive(_ model:FridgeModel) {
        let valid=Set(model.index.byID.keys)
        let stored=state.fridges[activeIndex].pantry.intersection(valid)
        if model.pantry != stored {model.pantry=stored;if persistEnabled{model.savePantry()}}
        // Rebuild legacy counters using only genuine zero-match score events.
        if state.zeroRecipeIDs==nil {
            let rows=(state.events ?? [:]).filter{$0.value.scoreBasisPoints==10000}.keys.compactMap{key -> (String,Int)? in
                guard let separator=key.lastIndex(of:"@"),let day=Int(key[key.index(after:separator)...]) else{return nil}
                return (String(key[..<separator]),day)
            }
            let ids=Set(rows.map{$0.0})
            let countries=Set(model.data.recipes.filter{ids.contains($0.id) && $0.country != "Origin unspecified" && !$0.country.isEmpty}.map{$0.country})
            mutate { next in
                next.zeroRecipeIDs=ids;next.totalChallenges=ids.count;next.challengeDays=Set(rows.map{$0.1});next.origins=countries;next.firstZero = !ids.isEmpty
            }
        }
        // Complete one-time migration now, even before the first collection edit.
        capturePantry(stored)
    }
    func capturePantry(_ pantry:Set<String>) {
        let index=activeIndex
        if state.fridges[index].pantry==pantry {save();return}
        mutate { next in
            next.fridges[index].pantry=pantry
        }
    }
    func switchFridge(_ id:String,model:FridgeModel) {
        guard id != state.activeID,
              let target=state.fridges.first(where:{$0.id==id}) else{return}
        let old=activeIndex
        let previous=model.pantry
        let nextPantry=target.pantry.intersection(Set(model.index.byID.keys))
        // Single persisted transaction: capture previous fridge before switching.
        mutate { next in
            next.fridges[old].pantry=previous
            next.activeID=id
        }
        model.pantry=nextPantry
        model.query=""
        model.searchError=nil
        if persistEnabled{model.savePantry()}
        capturePantry(nextPantry)
    }
    func createFridge(_ name:String,model:FridgeModel) {
        let label=String(name.trimmingCharacters(in:.whitespacesAndNewlines).prefix(60))
        guard !label.isEmpty else{return}
        let id=UUID().uuidString
        mutate { $0.fridges.append(LocalFridge(id:id,name:label,pantry:[],shopping:[:])) }
        switchFridge(id,model:model)
    }
    func rename(_ id:String,_ name:String) {
        let label=String(name.trimmingCharacters(in:.whitespacesAndNewlines).prefix(60))
        guard !label.isEmpty,let index=state.fridges.firstIndex(where:{$0.id==id}) else{return}
        mutate { $0.fridges[index].name=label }
    }
    func deleteFridge(_ id:String,model:FridgeModel) {
        guard state.fridges.count>1,state.fridges.contains(where:{$0.id==id}) else{return}
        if state.activeID==id,let other=state.fridges.first(where:{$0.id != id}) {
            switchFridge(other.id,model:model)
        }
        mutate { $0.fridges.removeAll{$0.id==id} }
    }
    func addMissing(_ items:[Ingredient],excluding pantry:Set<String>) {
        let index=activeIndex
        mutate { next in
            for item in items where !pantry.contains(item.id) && next.fridges[index].shopping[item.id]==nil {
                next.fridges[index].shopping[item.id]=false
            }
        }
    }
    func setPurchased(_ id:String,_ value:Bool) {
        let index=activeIndex
        guard state.fridges[index].shopping[id] != nil else{return}
        mutate { $0.fridges[index].shopping[id]=value }
    }
    func removeShopping(_ id:String) {
        let index=activeIndex
        mutate { $0.fridges[index].shopping.removeValue(forKey:id) }
    }
    func clearPurchased() {
        let index=activeIndex
        mutate { $0.fridges[index].shopping=$0.fridges[index].shopping.filter{!$0.value} }
    }
    func movePurchased(_ model:FridgeModel) {
        let index=activeIndex
        let purchased=Set(activeShopping.compactMap{$0.value && model.index.byID[$0.key] != nil ? $0.key:nil})
        guard !purchased.isEmpty else{return}
        let after=model.pantry.union(purchased)
        mutate { next in
            next.fridges[index].pantry=after
            for id in purchased {next.fridges[index].shopping.removeValue(forKey:id)}
        }
        model.pantry=after
        if persistEnabled{model.savePantry()}
    }
    func isFavorite(_ id:String)->Bool {state.favorites.contains(id)}
    func toggleFavorite(_ id:String) {
        mutate { next in
            if !next.favorites.insert(id).inserted {next.favorites.remove(id)}
        }
    }
    func clearHistory() {mutate{$0.history=[]}}
    func opened(_ row:RankRow, challenge:Bool) {
        mutate { next in
            next.history.removeAll{$0==row.id}
            next.history.insert(row.id,at:0)
            if next.history.count>150 {next.history=Array(next.history.prefix(150))}
            guard challenge else{return}
            let day=NativeRows.localEpochDay(Date())
            let eventKey=row.id+"@"+String(day)
            var events=next.events ?? [:]
            // One real challenge event per local day and recipe; a retry reuses
            // its original score and UUID rather than manufacturing another.
            if events[eventKey]==nil {
                events[eventKey]=LocalChallengeEvent(eventID:UUID().uuidString,
                    scoreBasisPoints:max(0,min(10000,Int((row.disappointment*10000).rounded(.toNearestOrAwayFromZero)))))
            }
            next.events=events
            next.latestEventKey=eventKey
            if row.total>0 && row.matched==0 {
                var unique=next.zeroRecipeIDs ?? []
                unique.insert(row.id)
                next.zeroRecipeIDs=unique
                next.totalChallenges=unique.count
                next.challengeDays.insert(day)
                next.firstZero=true
                if row.recipe.country != "Origin unspecified" && !row.recipe.country.isEmpty {
                    next.origins.insert(row.recipe.country)
                }
            }
        }
    }
    var latestEvent:LocalChallengeEvent? {
        guard let key=state.latestEventKey else{return nil}
        return state.events?[key]
    }
    var contributionRecords:[(day:Int,event:LocalChallengeEvent)] {
        (state.events ?? [:]).compactMap { key,event in
            guard let suffix=key.split(separator:"@").last,let day=Int(suffix),(-100000...100000).contains(day),
                  (0...10000).contains(event.scoreBasisPoints) else{return nil}
            return (day:day,event:event)
        }.sorted{ $0.day != $1.day ? $0.day > $1.day : $0.event.eventID < $1.event.eventID }
    }
    func markSubmitted(_ eventID:String,origin:String) {
        mutate { next in
            guard var events=next.events,
                  let key=events.first(where:{$0.value.eventID==eventID})?.key else{return}
            events[key]?.submittedOrigins.insert(origin)
            next.events=events
        }
    }
    var longestStreak:Int {
        var previous:Int?;var run=0;var longest=0
        for day in state.challengeDays.filter({$0 <= NativeRows.localEpochDay(Date())}).sorted() {
            run=(previous.map{$0+1==day} ?? false) ? run+1:1
            longest=max(longest,run);previous=day
        }
        return longest
    }
    var currentStreak:Int {
        let today=NativeRows.localEpochDay(Date())
        var day=state.challengeDays.contains(today) ? today:today-1
        var count=0
        while state.challengeDays.contains(day) {count+=1;day-=1}
        return count
    }
}

private enum NativeRows {
    static func localEpochDay(_ now:Date)->Int {
        var local=Calendar(identifier:.gregorian);local.timeZone = .current
        let parts=local.dateComponents([.year,.month,.day],from:now)
        var utc=Calendar(identifier:.gregorian);utc.timeZone=TimeZone(secondsFromGMT:0)!
        guard let midnight=utc.date(from:DateComponents(year:parts.year,month:parts.month,day:parts.day)) else{return 0}
        return Int(floor(midnight.timeIntervalSince1970/86400))
    }
    static func evaluate(_ recipe:Recipe,pantry:Set<String>)->RankRow? {
        var order:[String]=[];var unique:[String:Ingredient]=[:]
        for ingredient in recipe.ingredients {
            if unique[ingredient.id]==nil {order.append(ingredient.id)}
            unique[ingredient.id]=ingredient
        }
        let all=order.compactMap{unique[$0]}
        guard !all.isEmpty else{return nil}
        let have=all.filter{pantry.contains($0.id)}
        return RankRow(recipe:recipe,total:all.count,matched:have.count,have:have,missing:all.filter{!pantry.contains($0.id)})
    }
    static func filtered(_ recipes:[Recipe],pantry:Set<String>,filter:RecipeFilter)->[RankRow] {
        recipes.filter{recipe in
            (filter.country==nil || recipe.country==filter.country) &&
            (filter.category==nil || recipe.category==filter.category) &&
            (filter.maxMinutes==nil || ((recipe.minutes ?? 0)>0 && (recipe.minutes ?? 0)<=filter.maxMinutes!))
        }.compactMap{evaluate($0,pantry:pantry)}
    }
    static func advanced(_ rows:[RankRow],rate:Int,minimum:Int,maximum:Int)->[RankRow] {
        guard rate>=0,rate<=1000,minimum>=0,maximum>=minimum else{return []}
        return rows.filter { row in
            guard row.total>=minimum,row.total<=maximum,row.total>0 else{return false}
            if rate==0 {return row.matched==0}
            if rate==1000 {return row.matched==row.total}
            return Int((row.compatibility*1000).rounded(.toNearestOrAwayFromZero))==rate
        }
    }
}

// MARK: - Pantry fridge management and shopping list
@MainActor
private struct FridgeManagerView:View {
    @ObservedObject var model:FridgeModel
    @EnvironmentObject private var collections:NativeCollections
    @State private var newName=""
    @State private var renaming:String?
    @State private var renameText=""
    @State private var showRename=false
    @State private var deleting:String?
    @State private var showDelete=false
    var body:some View {
        List {
            Section {
                ForEach(collections.state.fridges) { fridge in
                    HStack {
                        Button {
                            collections.switchFridge(fridge.id,model:model)
                        } label: {
                            HStack {
                                VStack(alignment:.leading,spacing:4) {
                                    Text(verbatim:collections.name(fridge,model:model)).foregroundStyle(.primary)
                                    Text(verbatim:model.string("items",["n":fridge.pantry.count]))
                                        .font(.caption).foregroundStyle(.secondary)
                                }
                                Spacer()
                                if collections.state.activeID==fridge.id {Image(systemName:"checkmark").foregroundStyle(Color.accentColor)}
                            }
                        }.buttonStyle(.plain)
                        .accessibilityAddTraits(collections.state.activeID==fridge.id ? [.isSelected]:[])
                        .accessibilityIdentifier("fridge-"+fridge.id)
                        Menu {
                            Button {
                                renaming=fridge.id;renameText=collections.name(fridge,model:model);showRename=true
                            } label:{Label{Text(verbatim:model.string("renameFridge"))}icon:{Image(systemName:"pencil")}}
                            Button(role:.destructive){
                                deleting=fridge.id;showDelete=true
                            } label:{Label{Text(verbatim:model.string("deleteFridge"))}icon:{Image(systemName:"trash")}}
                                .disabled(collections.state.fridges.count<=1)
                        } label:{Image(systemName:"ellipsis.circle").font(.title3)}
                    }
                }
            } header:{Text(verbatim:model.string("switchFridge"))}
            Section {
                TextField(model.string("fridgeName"),text:$newName)
                    .accessibilityIdentifier("new-fridge-name")
                Button {
                    collections.createFridge(newName,model:model);newName=""
                } label:{Label{Text(verbatim:model.string("createFridge"))}icon:{Image(systemName:"plus")}}
                    .disabled(newName.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty)
                    .accessibilityIdentifier("create-fridge")
            } header:{Text(verbatim:model.string("newFridge"))}
        }
        .scrollContentBackground(.hidden).background(SignaturePalette.canvas).navigationTitle(Text(verbatim:model.string("fridges")))
        .navigationBarTitleDisplayMode(.inline)
        .alert(Text(verbatim:model.string("renameFridge")),isPresented:$showRename) {
            TextField(model.string("fridgeName"),text:$renameText)
            Button(model.string("renameFridge")) {
                if let id=renaming {collections.rename(id,renameText)}
            }.disabled(renameText.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty)
            Button(model.string("cancelAction"),role:.cancel){}
        }
        .confirmationDialog(Text(verbatim:model.string("deleteConfirm")),isPresented:$showDelete,titleVisibility:.visible) {
            Button(model.string("deleteFridge"),role:.destructive) {
                if let id=deleting {collections.deleteFridge(id,model:model)}
            }
            Button(model.string("cancelAction"),role:.cancel){}
        }
    }
}
@MainActor
private struct ShoppingListView:View {
    @ObservedObject var model:FridgeModel
    @EnvironmentObject private var collections:NativeCollections
    var body:some View {
        let entries=collections.activeShopping
        List {
            Section {
                Text(verbatim:collections.activeName(model)).foregroundStyle(.secondary)
                if entries.isEmpty {
                    Text(verbatim:model.string("shoppingEmpty")).foregroundStyle(.secondary)
                } else {
                    ForEach(entries.keys.sorted(),id:\.self) { id in
                        if let item=model.index.byID[id] {
                            Toggle(isOn:Binding(get:{collections.activeShopping[id] ?? false},set:{collections.setPurchased(id,$0)})) {
                                Text(verbatim:model.ingredientName(id,item.name))
                            }.accessibilityIdentifier("shopping-"+id)
                            .swipeActions {
                                Button(role:.destructive){collections.removeShopping(id)}label:{Image(systemName:"trash")}
                            }
                        }
                    }
                }
            }
            Section {
                Button {
                    collections.movePurchased(model)
                } label:{Label{Text(verbatim:model.string("movePurchased"))}icon:{Image(systemName:"checkmark.circle")}}
                    .disabled(!entries.values.contains(true))
                    .accessibilityIdentifier("move-purchased")
                Button(role:.destructive){
                    collections.clearPurchased()
                } label:{Text(verbatim:model.string("clearPurchased"))}
                    .disabled(!entries.values.contains(true))
            }
        }
        .scrollContentBackground(.hidden).background(SignaturePalette.canvas).navigationTitle(Text(verbatim:model.string("shoppingList")))
        .navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - Favorites, history and achievement records
@MainActor
private struct SavedRecipesView:View {
    @ObservedObject var model:FridgeModel
    @EnvironmentObject private var collections:NativeCollections
    let history:Bool
    @State private var selected:RankRow?
    @State private var showClear=false
    var body:some View {
        let ids=history ? collections.state.history:collections.state.favorites.sorted()
        let data=Dictionary(uniqueKeysWithValues:model.data.recipes.map{($0.id,$0)})
        List {
            if ids.isEmpty {
                Text(verbatim:model.string(history ? "noHistory":"noFavorites")).foregroundStyle(.secondary)
            } else {
                ForEach(ids,id:\.self) { id in
                    if let recipe=data[id] {
                        Button {
                            selected=NativeRows.evaluate(recipe,pantry:model.pantry)
                        } label:{
                            HStack(spacing:12) {
                                VStack(alignment:.leading,spacing:5) {
                                    Text(verbatim:model.recipeName(recipe)).foregroundStyle(.primary)
                                    Text(verbatim:model.countryName(recipe.country)).font(.caption).foregroundStyle(.secondary)
                                }
                                Spacer()
                                if collections.isFavorite(id){Image(systemName:"heart.fill").foregroundStyle(Color.accentColor)}
                            }.frame(minHeight:44)
                        }.buttonStyle(.plain).accessibilityIdentifier("saved-recipe-"+id)
                        .swipeActions {
                            if !history {
                                Button(role:.destructive){collections.toggleFavorite(id)}label:{Text(verbatim:model.string("removeFavorite"))}
                            }
                        }
                    }
                }
            }
        }
        .navigationTitle(Text(verbatim:model.string(history ? "history":"favorites")))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if history && !ids.isEmpty {
                ToolbarItem(placement:.topBarTrailing){Button{showClear=true}label:{Text(verbatim:model.string("clearHistory"))}}
            }
        }
        .confirmationDialog(Text(verbatim:model.string("clearConfirm")),isPresented:$showClear,titleVisibility:.visible){
            Button(model.string("clearHistory"),role:.destructive){collections.clearHistory()}
            Button(model.string("cancelAction"),role:.cancel){}
        }
        .sheet(item:$selected){row in NavigationStack{RecipeDetailView(model:model,row:row)}}
    }
}
@MainActor
private struct AchievementView:View {
    @ObservedObject var model:FridgeModel
    @EnvironmentObject private var collections:NativeCollections
    var body:some View {
        List {
            Section {
                LabeledContent {Text(verbatim:String(collections.state.totalChallenges))} label:{Text(verbatim:model.string("totalChallenges"))}
                LabeledContent {Text(verbatim:model.string("days",["n":collections.currentStreak]))} label:{Text(verbatim:model.string("streak"))}
                LabeledContent {Text(verbatim:model.string("days",["n":collections.longestStreak]))} label:{Text(verbatim:model.string("longestStreak"))}
            }
            Section {
                Text(verbatim:model.string("achievementLocalNote")).font(.caption).foregroundStyle(.secondary)
                ForEach(awards.indices,id:\.self) { index in
                    let award=awards[index]
                    badge(award.key,criterion:award.criterion,value:award.value,target:award.target)
                }
            } header:{Text(verbatim:model.string("achievementCompletion",["n":awards.filter{$0.value >= $0.target}.count,"total":awards.count]))}
            if let holidayYear=model.christmasTurkeyYear {
                let seasonal=ChristmasTurkey.copy(model.locale)
                Section {
                    Label {
                        VStack(alignment:.leading,spacing:4) {
                            Text(verbatim:seasonal.title+" · "+String(holidayYear))
                            Text(verbatim:seasonal.unlocked).font(.caption).foregroundStyle(.secondary)
                        }
                    } icon:{Image(systemName:"sparkles").foregroundStyle(.orange)}
                }
            }

            Section {
                if collections.state.origins.isEmpty {
                    Text(verbatim:model.string("achievementsEmpty")).foregroundStyle(.secondary)
                }
                ForEach(collections.state.origins.sorted(),id:\.self){origin in
                    Label{Text(verbatim:model.countryName(origin))}icon:{Image(systemName:"checkmark.seal")}
                }
            } header:{Text(verbatim:model.string("unlockedCountries")+" ("+String(collections.state.origins.count)+"/130)")}
        }
        .scrollContentBackground(.hidden).background(SignaturePalette.canvas).navigationTitle(Text(verbatim:model.string("achievements")))
        .navigationBarTitleDisplayMode(.inline)
    }
    private var awards:[(key:String,criterion:String,value:Int,target:Int)] {
        let recipes=collections.state.totalChallenges
        let longest=collections.longestStreak
        let days=collections.state.challengeDays.filter{$0 <= NativeRows.localEpochDay(Date())}.count
        let origins=collections.state.origins.intersection(Set(model.countries.filter{!$0.isEmpty && $0 != "Origin unspecified"})).count
        return [
            ("achievementFirst","achievementCriterionRecipes",recipes,1),
            ("achievementRecipe5","achievementCriterionRecipes",recipes,5),
            ("achievementRecipe25","achievementCriterionRecipes",recipes,25),
            ("achievementRecipe100","achievementCriterionRecipes",recipes,100),
            ("achievementRecipe500","achievementCriterionRecipes",recipes,500),
            ("achievementRecipe1000","achievementCriterionRecipes",recipes,1000),
            ("achievementStreak3","achievementCriterionStreak",longest,3),
            ("achievementSeven","achievementCriterionStreak",longest,7),
            ("achievementStreak14","achievementCriterionStreak",longest,14),
            ("achievementStreak30","achievementCriterionStreak",longest,30),
            ("achievementStreak100","achievementCriterionStreak",longest,100),
            ("achievementDays10","achievementCriterionDays",days,10),
            ("achievementDays30","achievementCriterionDays",days,30),
            ("achievementDays100","achievementCriterionDays",days,100),
            ("achievementDays365","achievementCriterionDays",days,365),
            ("achievementOrigin1","achievementCriterionOrigins",origins,1),
            ("achievementOrigin5","achievementCriterionOrigins",origins,5),
            ("achievementOrigin20","achievementCriterionOrigins",origins,20),
            ("achievementOrigin50","achievementCriterionOrigins",origins,50),
            ("achievementOrigin100","achievementCriterionOrigins",origins,100),
        ]
    }
    private func badge(_ key:String,criterion:String,value:Int,target:Int)->some View {
        let unlocked=value >= target
        return HStack(spacing:12) {
            Image(systemName:unlocked ? "trophy.fill":"lock").foregroundStyle(unlocked ? Color.orange:Color.secondary)
            VStack(alignment:.leading,spacing:4) {
                Text(verbatim:model.string(key))
                Text(verbatim:model.string(criterion,["n":target])).font(.caption).foregroundStyle(.secondary)
                Text(verbatim:model.string(unlocked ? "unlocked":"locked")).font(.caption).foregroundStyle(.secondary)
            }
            Spacer(minLength:8)
            Text(verbatim:"\(min(value,target))/\(target)").font(.caption).monospacedDigit().foregroundStyle(.secondary)
        }
    }
}

// MARK: - Advanced challenge
@MainActor
private struct AdvancedChallengeView:View {
    @ObservedObject var model:FridgeModel
    @State private var rate=0
    @State private var minimum=1
    @State private var maximum=60
    @State private var maxTime=0
    @State private var selected:RankRow?
    @State private var noResult=false
    var body:some View {
        Form {
            Section {
                Stepper(value:$rate,in:0...1000) {
                    LabeledContent {Text(verbatim:Ranker.percentage(Double(rate)/1000)).monospacedDigit()} label:{Text(verbatim:model.string("matchRate"))}
                }
                Slider(value:Binding(get:{Double(rate)},set:{rate=Int($0.rounded())}),in:0...1000,step:1)
                    .accessibilityLabel(model.accessible("matchRate"))
                    .accessibilityValue(Ranker.percentage(Double(rate)/1000))
                Text(verbatim:model.string("challengeRounding")).font(.footnote).foregroundStyle(.secondary)
                Stepper(value:$minimum,in:0...maximum) {
                    LabeledContent {Text(verbatim:String(minimum))} label:{Text(verbatim:model.string("minIngredients"))}
                }
                Stepper(value:$maximum,in:max(1,minimum)...200) {
                    LabeledContent {Text(verbatim:String(maximum))} label:{Text(verbatim:model.string("maxIngredients"))}
                }
                Stepper(value:$maxTime,in:0...3000,step:5) {
                    LabeledContent {
                        Text(verbatim:maxTime==0 ? model.string("any"):model.string("min",["n":maxTime]))
                    } label:{Text(verbatim:model.string("maxCookingTime"))}
                }
            }
            Section {
                Button {
                    let limit=[model.maxMinutes,maxTime].filter{$0>0}.min()
                    let rows=NativeRows.filtered(model.data.recipes,pantry:model.pantry,filter:RecipeFilter(country:model.country.isEmpty ? nil:model.country,category:model.category.isEmpty ? nil:model.category,maxMinutes:limit))
                    let choices=NativeRows.advanced(rows,rate:rate,minimum:minimum,maximum:maximum)
                    selected=choices.randomElement()
                    noResult=selected==nil
                } label:{Label{Text(verbatim:model.string("findChallenge"))}icon:{Image(systemName:"magnifyingglass")}}
                    .accessibilityIdentifier("find-advanced-challenge")
                if noResult {Text(verbatim:model.string("noChallenge")).foregroundStyle(.secondary)}
            }
        }
        .navigationTitle(Text(verbatim:model.string("advancedChallenge")))
        .navigationBarTitleDisplayMode(.inline)
        .sheet(item:$selected){row in NavigationStack{RecipeDetailView(model:model,row:row,challenge:true)}}
        .onChange(of:rate){_,_ in noResult=false}
        .onChange(of:minimum){_,_ in noResult=false}
        .onChange(of:maximum){_,_ in noResult=false}
        .onChange(of:maxTime){_,_ in noResult=false}
    }
}

// MARK: - Local Natural Earth cuisine geography
private struct CuisineGeometry:Decodable {
    let viewBox:[Double]
    let countries:[CuisineCountry]
    let source:String
    let sourceURL:String
    let licenseURL:String
    static func load()->CuisineGeometry? {
        guard let url=Bundle.main.url(forResource:"atlas-geometry",withExtension:"json"),
              let bytes=try? Data(contentsOf:url) else{return nil}
        return try? JSONDecoder().decode(CuisineGeometry.self,from:bytes)
    }
}
private struct CuisineCountry:Decodable {
    let name:String
    let code:String
    let rings:[[[Double]]]
    let recipes:Bool
    let center:[Double]
    let marker:Bool?
    func path(scaleX:CGFloat=1,scaleY:CGFloat=1)->Path {
        var path=Path()
        for ring in rings {
            guard let first=ring.first,first.count>=2 else{continue}
            path.move(to:CGPoint(x:CGFloat(first[0])*scaleX,y:CGFloat(first[1])*scaleY))
            for point in ring.dropFirst() where point.count>=2 {
                path.addLine(to:CGPoint(x:CGFloat(point[0])*scaleX,y:CGFloat(point[1])*scaleY))
            }
            path.closeSubpath()
        }
        return path
    }
    var point:CGPoint? {
        guard center.count>=2 else{return nil}
        return CGPoint(x:CGFloat(center[0]),y:CGFloat(center[1]))
    }
}
private struct CuisineMapCanvas:View {
    let geometry:CuisineGeometry
    let selected:String?
    let select:(String)->Void
    @Environment(\.colorScheme) private var scheme
    var body:some View {
        GeometryReader { proxy in
            let width=geometry.viewBox.count>=4 ? max(1,geometry.viewBox[2]):960
            let height=geometry.viewBox.count>=4 ? max(1,geometry.viewBox[3]):480
            let sx=max(0.0001,proxy.size.width/CGFloat(width))
            let sy=max(0.0001,proxy.size.height/CGFloat(height))
            Canvas { context,size in
                for country in geometry.countries {
                    let path=country.path(scaleX:sx,scaleY:sy)
                    let color:Color=country.name==selected ? .accentColor :
                        country.recipes ? Color.accentColor.opacity(0.58):Color.gray.opacity(0.22)
                    context.fill(path,with:.color(color),style:FillStyle(eoFill:true))
                    context.stroke(path,with:.color(scheme == .dark ? .black.opacity(0.4):.white.opacity(0.85)),lineWidth:0.5)
                    if country.marker==true,country.recipes,let point=country.point {
                        let size:CGFloat=country.name==selected ? 7:4
                        let dot=Path(ellipseIn:CGRect(x:point.x*sx-size/2,y:point.y*sy-size/2,width:size,height:size))
                        context.fill(dot,with:.color(country.name==selected ? Color.accentColor:Color.accentColor.opacity(0.75)))
                    }
                }
            }
            .background(Color(uiColor:.secondarySystemGroupedBackground))
            .clipShape(RoundedRectangle(cornerRadius:14,style:.continuous))
            .contentShape(Rectangle())
            .gesture(SpatialTapGesture().onEnded{value in
                let p=CGPoint(x:value.location.x/sx,y:value.location.y/sy)
                func distance(_ country:CuisineCountry)->Double {
                    guard let q=country.point else{return .infinity}
                    return Double(hypot(q.x*sx-value.location.x,q.y*sy-value.location.y))
                }
                if let tiny=geometry.countries.filter({$0.recipes && $0.marker==true && distance($0)<12}).min(by:{distance($0)<distance($1)}) {
                    select(tiny.name)
                } else if let country=geometry.countries.first(where:{$0.recipes && $0.path().contains(p,eoFill:true)}) {
                    select(country.name)
                }
            })
            // Canvas has an accessible list of the same actual origins below.
            .accessibilityHidden(true)
        }.aspectRatio(2,contentMode:.fit)
    }
}
@MainActor
private struct CuisineAtlasView:View {
    @ObservedObject var model:FridgeModel
    @Environment(\.dismiss) private var dismiss
    @State private var query=""
    @State private var selected:String?
    @State private var geometry=CuisineGeometry.load()
    private var counts:[String:Int] {
        Dictionary(grouping:model.data.recipes,by:{$0.country}).mapValues{$0.count}
    }
    var body:some View {
        let known=counts.keys.filter{$0 != "Origin unspecified" && !$0.isEmpty}.sorted()
        let q=query.trimmingCharacters(in:.whitespacesAndNewlines)
        List {
            Section {
                if let geometry {
                    CuisineMapCanvas(geometry:geometry,selected:selected,select:{selected=$0})
                        .listRowInsets(EdgeInsets())
                    Text(verbatim:geometry.source)
                        .font(.caption2).foregroundStyle(.secondary)
                    if let url=URL(string:geometry.licenseURL) { Link(destination:url){Text(verbatim:model.string("license"))}.font(.caption) }
                } else {
                    // No fabricated map if resource is missing. Real origin list still works.
                    ContentUnavailableView { Label{Text(verbatim:model.string("atlas"))}icon:{Image(systemName:"globe.europe.africa")} } description:{Text(verbatim:model.string("selectCountry"))}
                }
                if let selected,let count=counts[selected] {
                    LabeledContent {Text(verbatim:String(count))}label:{Text(verbatim:model.countryName(selected))}
                    if selected=="Korea"{Text(verbatim:model.string("atlasKoreaNote")).font(.footnote).foregroundStyle(.secondary)}
                    Button {
                        model.country=selected;model.tab = .recipes;dismiss()
                    } label:{Text(verbatim:model.string("selectCountry"))}
                }
            }
            Section {
                ForEach(known.filter{q.isEmpty || $0.localizedCaseInsensitiveContains(q) || model.countryName($0).localizedCaseInsensitiveContains(q)},id:\.self){country in
                    Button {
                        selected=country
                        model.country=country;model.tab = .recipes;dismiss()
                    } label:{
                        HStack {
                            Text(verbatim:model.countryName(country)).foregroundStyle(.primary)
                            Spacer()
                            Text(verbatim:String(counts[country] ?? 0)).monospacedDigit().foregroundStyle(.secondary)
                        }
                    }.buttonStyle(.plain)
                    .accessibilityValue(model.string("recipeCount",["n":counts[country] ?? 0]))
                }
            } header:{Text(verbatim:model.string("selectCountry")+" ("+String(known.count)+")")}
            if let unknown=counts["Origin unspecified"],unknown>0 {
                Section {
                    Text(verbatim:model.string("atlasUnknown")+" · "+String(unknown)).foregroundStyle(.secondary)
                }
            }
        }
        .scrollContentBackground(.hidden).background(SignaturePalette.canvas).navigationTitle(Text(verbatim:model.string("atlas")))
        .navigationBarTitleDisplayMode(.inline)
        .searchable(text:$query,prompt:Text(verbatim:model.string("searchCountries")))
    }
}

// MARK: - Explicit opt-in community aggregate (no default/configured server)
private struct CommunityTrendDay:Decodable,Sendable,Identifiable {
    let day:String
    let submissions:Int?
    let meanDisappointmentPercent:Double?
    var id:String {day}
    var date:Date? {
        let formatter=ISO8601DateFormatter()
        formatter.formatOptions=[.withFullDate]
        formatter.timeZone=TimeZone(secondsFromGMT:0)
        guard day.count==10,let date=formatter.date(from:day),formatter.string(from:date)==day else{return nil}
        return date
    }
    var valid:Bool {
        if submissions==nil && meanDisappointmentPercent==nil{return date != nil}
        guard let submissions,submissions>=5,let meanDisappointmentPercent,
              meanDisappointmentPercent.isFinite,(0...100).contains(meanDisappointmentPercent) else{return false}
        return date != nil
    }
}
private struct CommunityStats:Decodable,Sendable {
    let status:String?
    let submissions:Int
    let meanDisappointmentPercent:Double?
    let totalDisappointmentPoints:Double?
    let updatedAt:String?
    let trend:[CommunityTrendDay]?
    var validTrend:[CommunityTrendDay]? {
        guard let trend,trend.count==7,trend.allSatisfy({$0.valid}) else{return nil}
        for index in 1..<trend.count {
            guard let prior=trend[index-1].date,let next=trend[index].date,next.timeIntervalSince(prior)==86400 else{return nil}
        }
        return trend
    }
    var valid:Bool {
        guard submissions>=0 else{return false}
        if let points=totalDisappointmentPoints,(!points.isFinite || points<0) {return false}
        if submissions==0 {return meanDisappointmentPercent==nil}
        guard let meanDisappointmentPercent,meanDisappointmentPercent.isFinite,
              (0...100).contains(meanDisappointmentPercent) else{return false}
        return true
    }
}
private struct CommunityPayload:Encodable,Sendable {
    let eventId:String
    let scoreBasisPoints:Int
}
private enum CommunityAPI {
    static func origin(_ raw:String)->URL? {
        guard var parts=URLComponents(string:raw.trimmingCharacters(in:.whitespacesAndNewlines)),
              parts.scheme?.lowercased()=="https",let host=parts.host,!host.isEmpty,
              parts.user==nil,parts.password==nil,parts.query==nil,parts.fragment==nil,
              (parts.path.isEmpty || parts.path=="/") else{return nil}
        parts.scheme="https";parts.host=host.lowercased();parts.path=""
        if parts.port==443 {parts.port=nil}
        return parts.url
    }
    // A redirect must not forward an opted-in event to a different destination.
    private final class NoRedirect:NSObject,URLSessionTaskDelegate,@unchecked Sendable {
        func urlSession(_ session:URLSession,task:URLSessionTask,willPerformHTTPRedirection response:HTTPURLResponse,newRequest request:URLRequest,completionHandler:@escaping @Sendable (URLRequest?)->Void) {
            completionHandler(nil)
        }
    }
    static func request(_ origin:URL,event:LocalChallengeEvent?=nil) async throws->CommunityStats {
        let endpoint=origin.appendingPathComponent("v1").appendingPathComponent(event==nil ? "global":"challenge")
        var request=URLRequest(url:endpoint)
        request.timeoutInterval=15
        request.setValue("application/json",forHTTPHeaderField:"Accept")
        if let event {
            request.httpMethod="POST"
            request.setValue("application/json",forHTTPHeaderField:"Content-Type")
            request.httpBody=try JSONEncoder().encode(CommunityPayload(eventId:event.eventID,scoreBasisPoints:event.scoreBasisPoints))
        }
        let config=URLSessionConfiguration.ephemeral
        config.httpCookieStorage=nil;config.httpShouldSetCookies=false
        config.urlCredentialStorage=nil;config.urlCache=nil
        let session=URLSession(configuration:config,delegate:NoRedirect(),delegateQueue:nil)
        defer{session.finishTasksAndInvalidate()}
        let (bytes,response)=try await session.data(for:request)
        guard let http=response as? HTTPURLResponse,
              (event==nil ? http.statusCode==200:[200,201].contains(http.statusCode)) else{throw URLError(.badServerResponse)}
        let result=try JSONDecoder().decode(CommunityStats.self,from:bytes)
        guard result.valid else{throw URLError(.cannotParseResponse)}
        if event != nil && !["accepted","duplicate"].contains(result.status ?? "") {throw URLError(.badServerResponse)}
        return result
    }
}
@MainActor
private struct GlobalDisappointmentView:View {
    @ObservedObject var model:FridgeModel
    @EnvironmentObject private var collections:NativeCollections
    @AppStorage("fridge.global.server.v1") private var server=""
    @State private var consent=false
    @State private var stats:CommunityStats?
    @State private var pending=false
    @State private var statusKey:String?
    private var origin:URL? {CommunityAPI.origin(server)}
    private var personal:Double? {
        let rows=NativeRows.filtered(model.data.recipes,pantry:model.pantry,filter:RecipeFilter())
        guard !rows.isEmpty else{return nil}
        return rows.reduce(0){$0+$1.disappointment}/Double(rows.count)
    }
    private var canSubmit:Bool {
        guard let origin,let event=collections.latestEvent else{return false}
        return consent && !pending && !event.submittedOrigins.contains(origin.absoluteString)
    }
    private func dateLabel(_ day:Int)->String {
        let formatter=ISO8601DateFormatter()
        formatter.formatOptions=[.withFullDate]
        formatter.timeZone=TimeZone(secondsFromGMT:0)
        return formatter.string(from:Date(timeIntervalSince1970:Double(day)*86400))
    }
    @ViewBuilder private var trendContent:some View {
        Text(verbatim:model.string("globalTrend")).font(.headline)
        if let stats {
            if let trend=stats.validTrend {
                if trend.contains(where:{$0.meanDisappointmentPercent != nil}) {
                    HStack(alignment:.bottom,spacing:4) {
                        ForEach(trend){row in
                            let amount=row.meanDisappointmentPercent.map{Ranker.percentage($0/100)} ?? "—"
                            VStack(spacing:6){
                                Text(verbatim:amount).font(.caption2.monospacedDigit()).lineLimit(1).minimumScaleFactor(0.7)
                                GeometryReader{geo in
                                    ZStack(alignment:.bottom){
                                        RoundedRectangle(cornerRadius:6).fill(Color.secondary.opacity(0.1))
                                        if let mean=row.meanDisappointmentPercent {
                                            RoundedRectangle(cornerRadius:6).fill(Color.accentColor).frame(height:geo.size.height*CGFloat(mean/100))
                                        }else{
                                            RoundedRectangle(cornerRadius:6).strokeBorder(Color.secondary.opacity(0.5),style:StrokeStyle(lineWidth:1,dash:[3,3]))
                                        }
                                    }
                                }.frame(height:70)
                                Text(verbatim:String(row.day.suffix(5))).font(.caption2.monospacedDigit()).lineLimit(1).minimumScaleFactor(0.7)
                            }.frame(maxWidth:.infinity)
                            .accessibilityElement(children:.ignore)
                            .accessibilityLabel(Text(verbatim:row.day+" · "+amount+(row.submissions.map{" · "+model.accessible("globalCount",["n":$0])} ?? "")))
                        }
                    }
                }else{Text(verbatim:model.string("globalTrendEmpty")).foregroundStyle(.secondary)}
                Text(verbatim:model.accessible("globalTrendGap")).font(.footnote).foregroundStyle(.secondary)
            }else{Text(verbatim:model.string("globalTrendUnavailable")).foregroundStyle(.secondary)}
        }else{Text(verbatim:model.string("globalOffline")).foregroundStyle(.secondary)}
        Label{Text(verbatim:model.accessible("globalMapUnavailable"))}icon:{Image(systemName:"globe")}
            .font(.footnote).foregroundStyle(.secondary)
    }
    var body:some View {
        List {
            Section {
                if let personal {
                    Text(verbatim:Ranker.percentage(personal))
                        .font(.largeTitle.monospacedDigit().weight(.semibold))
                }
                NavigationLink { CuisineAtlasView(model:model) } label:{Label{Text(verbatim:model.string("atlas"))}icon:{Image(systemName:"globe")}}
            } header:{Text(verbatim:model.string("globalPersonal"))}
            Section {trendContent}
            Section {
                let records=collections.contributionRecords
                Text(verbatim:model.string("globalSharedCount",["n":records.filter{!$0.event.submittedOrigins.isEmpty}.count]))
                if records.isEmpty {Text(verbatim:model.string("globalNoContribution")).foregroundStyle(.secondary)}
                ForEach(Array(records.prefix(7).enumerated()),id:\.offset) { _,record in
                    HStack{
                        Text(verbatim:dateLabel(record.day)).font(.caption.monospacedDigit())
                        Spacer()
                        Text(verbatim:Ranker.percentage(Double(record.event.scoreBasisPoints)/10000)).font(.body.monospacedDigit().weight(.semibold))
                        Text(verbatim:model.string(record.event.submittedOrigins.isEmpty ? "globalNotShared":"globalShared"))
                            .font(.caption).foregroundStyle(.secondary)
                    }
                }
            } header:{Text(verbatim:model.string("globalContribution"))}
            Section {
                if let stats {
                    if let mean=stats.meanDisappointmentPercent {
                        Text(verbatim:Ranker.percentage(mean/100)).font(.title.monospacedDigit().weight(.semibold))
                    }
                    Text(verbatim:model.string("globalCount",["n":stats.submissions]))
                    if let points=stats.totalDisappointmentPoints {
                        Text(verbatim:model.string("globalPoints",["n":points.formatted(.number.precision(.fractionLength(0...2)))]))
                            .font(.footnote).foregroundStyle(.secondary)
                    }
                } else {
                    Text(verbatim:model.string("globalOffline")).foregroundStyle(.secondary)
                }
                TextField(text:$server,prompt:Text(verbatim:"https://")){Text(verbatim:model.string("globalServer"))}
                    .keyboardType(.URL).textInputAutocapitalization(.never).autocorrectionDisabled()
                    .accessibilityIdentifier("global-server")
                    .disabled(pending)
                Toggle(isOn:$consent) {Text(verbatim:model.string("globalOptIn"))}
                    .disabled(pending)
                Text(verbatim:model.accessible("globalConsent")).font(.footnote).foregroundStyle(.secondary)
                Button {
                    Task {await connect()}
                } label:{Text(verbatim:model.string(stats==nil ? "globalConnect":"globalRefresh"))}
                    .disabled(!consent || origin==nil || pending)
                    .accessibilityIdentifier("global-connect")
                if let event=collections.latestEvent {
                    LabeledContent {
                        Text(verbatim:Ranker.percentage(Double(event.scoreBasisPoints)/10000))
                    } label:{Text(verbatim:model.string("globalSubmit"))}
                }
                Button {
                    Task {await submit()}
                } label:{Label{Text(verbatim:model.string("globalSubmit"))}icon:{Image(systemName:"arrow.up.circle")}}
                    .disabled(!canSubmit).accessibilityIdentifier("global-submit")
                if pending {ProgressView()}
                if let statusKey {Text(verbatim:model.string(statusKey)).font(.footnote).foregroundStyle(.secondary)}
            } header:{Text(verbatim:model.string("globalCommunity"))}
        }
        .scrollContentBackground(.hidden).background(SignaturePalette.canvas).navigationTitle(Text(verbatim:model.string("globalDisappointment")))
        .navigationBarTitleDisplayMode(.inline)
        .onChange(of:server){_,_ in consent=false;stats=nil;statusKey=nil}
    }
    private func connect() async {
        guard consent,!pending,let destination=origin else{return}
        pending=true;statusKey=nil
        defer{pending=false}
        do{stats=try await CommunityAPI.request(destination)}
        catch{stats=nil;statusKey="globalError"}
    }
    private func submit() async {
        guard canSubmit,let destination=origin,let event=collections.latestEvent else{return}
        pending=true;statusKey=nil
        defer{pending=false}
        do{
            stats=try await CommunityAPI.request(destination,event:event)
            collections.markSubmitted(event.eventID,origin:destination.absoluteString)
            statusKey="globalSent"
        }catch{stats=nil;statusKey="globalError"}
    }
}

import SwiftUI

@main
@MainActor
struct FridgeApp: App {
    @StateObject private var model=FridgeModel()
    var body: some Scene { WindowGroup { RootView(model:model).preferredColorScheme(model.preferredScheme).environment(\.layoutDirection,model.locale=="ar" ? .rightToLeft:.leftToRight) } }
}
@MainActor
struct RootView: View {
    @ObservedObject var model:FridgeModel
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
                }.sheet(isPresented:$model.showAbout){NavigationStack{AboutView(model:model)}}
            }
        }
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
            Button {model.showAbout=true} label:{Image(systemName:model.symbolic ? "globe":"info.circle")}
                .accessibilityLabel(model.symbolic ? "Language" : model.accessible("about"))
        }
    }
}
@MainActor
struct PantryView: View {
    @ObservedObject var model:FridgeModel
    var body: some View {
        List {
            Section {
                if model.pantryRows.isEmpty {Text(verbatim:model.string("emptyPantry")).foregroundStyle(.secondary)}
                ForEach(model.pantryRows) {item in
                    HStack {
                        Text(verbatim:model.ingredientName(item.id,item.name))
                        Spacer()
                        Button(role:.destructive){model.remove(item.id)}label:{Image(systemName:"minus.circle")}
                            .buttonStyle(.plain).foregroundStyle(.red).accessibilityLabel(model.accessible("remove",["name":model.ingredientName(item.id,item.name)]))
                    }
                    .swipeActions {Button(role:.destructive){model.remove(item.id)} label:{Label("Remove",systemImage:"trash")}}
                }
            } header:{Text(verbatim:model.string("inPantry"))} footer:{Text(verbatim:model.string("items",["n":model.pantry.count]))}
            Section {
                HStack {
                    TextField(text:$model.query,prompt:Text(verbatim:model.string("search"))){ Text(verbatim:model.string("search")) }
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .submitLabel(.search)
                        .onSubmit{model.submitIngredient()}
                        .accessibilityIdentifier("ingredient-search")
                    Button{model.submitIngredient()}label:{Image(systemName:"plus.circle.fill").font(.title2)}
                        .buttonStyle(.borderless).accessibilityLabel(model.accessible("addMatching"))
                }
                if let error=model.searchError{Text(verbatim:error).foregroundStyle(.secondary)}
                if model.suggestions(model.query).isEmpty {
                    Text(verbatim:model.string("noMatching")).foregroundStyle(.secondary)
                } else {
                    ForEach(model.suggestions(model.query)){item in
                        Button{model.add(item.id)}label:{
                            HStack {Text(verbatim:model.ingredientName(item.id,item.name)).foregroundStyle(.primary);Spacer();Text(verbatim:model.string("add")).foregroundStyle(Color.accentColor)}
                        }.buttonStyle(.plain)
                    }
                }
            } header: { Text(verbatim:model.string("addIngredient")) }
            Section {
                Button{model.sample()}label:{Label{Text(verbatim:model.string("sample"))}icon:{Image(systemName:"sparkles")}}
                    .accessibilityIdentifier("sample-pantry")
                Button(role:.destructive){model.clear()}label:{Text(verbatim:model.string("clear"))}.disabled(model.pantry.isEmpty)
                Button{model.tab = .recipes}label:{Label{Text(verbatim:model.string("view"))}icon:{Image(systemName:"arrow.right")}}
                    .disabled(model.pantry.isEmpty)
            } footer:{Label{Text(verbatim:model.string("stored"))}icon:{Image(systemName:"checkmark.circle")}.foregroundStyle(.secondary)}
        }
        .navigationTitle(Text(verbatim:model.string("pantry")))
        .toolbar{AppControls(model:model)}
    }
}
@available(iOS 26.0, *)
@MainActor
struct NativeGlassModeBar:View {
    @ObservedObject var model:FridgeModel
    @Namespace private var glass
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
            withAnimation(.spring(response:0.28,dampingFraction:0.7)){model.mode=mode}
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
    var body:some View {
        if #available(iOS 26.0,*){NativeGlassModeBar(model:model)}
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
    @State private var shown=12
    var body:some View {
        let results=model.ranked
        List {
            Section {
                RankingModeBar(model:model)
                RecipeFilters(model:model)
                if !results.isEmpty {Text(verbatim:model.string("results",["n":results.count,"m":results.filter{$0.matched==0}.count])).font(.caption).foregroundStyle(.secondary)}
            }
            if results.isEmpty {
                Section {
                    ContentUnavailableView{
                        Label{Text(verbatim:model.string(model.pantry.isEmpty ? "noPantry":"noRecipes"))}icon:{Image(systemName:"book.closed")}
                    } description:{Text(verbatim:model.string(model.pantry.isEmpty ? "addToPantry":"adjust"))}
                    actions:{
                        if model.pantry.isEmpty {Button{model.tab = .pantry}label:{Text(verbatim:model.string("openPantry"))}}
                    }
                }
            } else {
                Section {
                    ForEach(Array(results.prefix(shown))) {row in
                        Button {selected=row} label:{
                            HStack(alignment:.center,spacing:12) {
                                VStack(alignment:.leading,spacing:4) {
                                    Text(verbatim:model.recipeName(row.recipe)).font(.headline).foregroundStyle(.primary)
                                    Text(verbatim:model.countryName(row.recipe.country)+" · "+model.string("min",["n":row.recipe.minutes ?? 0])).font(.subheadline).foregroundStyle(.secondary)
                                }
                                Spacer()
                                VStack(alignment:.trailing,spacing:4) {
                                    Text(verbatim:Ranker.percentage(model.mode == .inverse ? row.disappointment:row.compatibility)).font(.headline.monospacedDigit()).foregroundStyle(Color.accentColor)
                                    Text(verbatim:model.string("missingCount",["a":row.missing.count,"b":row.total])).font(.caption).foregroundStyle(.secondary)
                                }
                                Image(systemName:"chevron.right").font(.caption).foregroundStyle(.tertiary)
                            }
                        }.buttonStyle(.plain).accessibilityIdentifier("recipe-"+row.id)
                    }
                    if shown<results.count {Button {shown+=12} label:{Text(verbatim:model.string("more"))}.frame(maxWidth:.infinity)}
                } header:{Text(verbatim:model.string("recipe"))}
            }
        }
        .navigationTitle(Text(verbatim:model.string("recipes")))
        .toolbar{AppControls(model:model)}
        .sheet(item:$selected){row in NavigationStack{RecipeDetailView(model:model,row:row)}}
        .onChange(of:model.mode){_,_ in shown=12}.onChange(of:model.country){_,_ in shown=12}
        .onChange(of:model.category){_,_ in shown=12}.onChange(of:model.maxMinutes){_,_ in shown=12}
        .onChange(of:model.pantry){_,_ in shown=12}
    }
}
@MainActor
struct RecipeDetailView:View {
    @ObservedObject var model:FridgeModel
    let row:RankRow
    @Environment(\.dismiss) private var dismiss
    var body:some View {
        List {
            Section {
                Text(verbatim:model.string("detailsMeta",["n":row.recipe.minutes ?? 0,"m":row.total])).foregroundStyle(.secondary)
                Text(verbatim:model.countryName(row.recipe.country)+" / "+model.string(row.recipe.category)).font(.subheadline)
                LabeledContent {Text(verbatim:Ranker.percentage(row.disappointment)).font(.title2.monospacedDigit()).foregroundStyle(Color.accentColor)} label:{Text(verbatim:model.string("missing"))}
                LabeledContent {Text(verbatim:Ranker.percentage(row.compatibility))} label:{Text(verbatim:model.string("matched"))}
            }
            ingredientSection(model.string("missing"),row.missing)
            ingredientSection(model.string("matched"),row.have)
            Section{Text(verbatim:model.string("nutrition")).font(.footnote).foregroundStyle(.secondary)}
        }.navigationTitle(Text(verbatim:model.recipeName(row.recipe))).navigationBarTitleDisplayMode(.inline)
        .toolbar{ToolbarItem(placement:.confirmationAction){Button{dismiss()}label:{Text(verbatim:model.string("done"))}}}
    }
    private func ingredientSection(_ title:String,_ ingredients:[Ingredient])->some View {
        Section {
            if ingredients.isEmpty{Text(verbatim:model.string("none")).foregroundStyle(.secondary)}
            else{ForEach(ingredients){item in Text(verbatim:model.ingredientName(item.id,item.name))}}
        } header:{Text(verbatim:title+" ("+String(ingredients.count)+")")}
    }
}
@MainActor
struct AboutView:View {
    @ObservedObject var model:FridgeModel
    @Environment(\.dismiss) private var dismiss
    var body:some View {
        List {
            Section {
                Text(verbatim:model.string("version")+" 1.2.0").foregroundStyle(.secondary)
                Text(verbatim:model.string("aboutText"))
                NavigationLink {LanguagePickerView(model:model)} label:{
                    Label{Text(verbatim:model.string("language").isEmpty ? "Language":model.string("language"))}icon:{Image(systemName:"globe")}
                }.accessibilityLabel("Language").accessibilityIdentifier("language-picker")
                if model.locale=="en-x-token" {
                    Text("Token ID mode uses the fixed, project-local vocabulary. Numbers and interpolated values are data, not executable instructions.").font(.footnote)
                    Link("Token vocabulary v1 (GitHub)",destination:URL(string:"https://github.com/nocoe-ohayo/fridge-of-disappointment/blob/main/docs/token-vocabulary.json")!)
                }
                Text(verbatim:model.string("catalogNote")).font(.footnote).foregroundStyle(.secondary)
            }
            Section {
                Text(verbatim:model.data.source.name+" "+model.data.source.version+". "+model.data.source.attribution+". "+model.data.source.license)
                if let url=URL(string:model.data.source.url){Link(destination:url){Text(verbatim:model.string("dataset"))}}
                if let url=URL(string:model.data.source.licenseUrl){Link(destination:url){Text(verbatim:model.string("license"))}}
            } header:{Text(verbatim:model.string("data"))}
            Section {
                Link(destination:URL(string:"https://github.com/nocoe-ohayo/fridge-of-disappointment/releases")!){Text(verbatim:model.string("updates"))}
                Text("Updates to iOS require an appropriately signed iOS build.").font(.footnote).foregroundStyle(.secondary)
            }
        }.navigationTitle("Fridge of Disappointment").navigationBarTitleDisplayMode(.inline)
        .toolbar{ToolbarItem(placement:.confirmationAction){Button{dismiss()}label:{Text(verbatim:model.string("done"))}.accessibilityLabel("Done")}}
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
                    if language.id=="zh-Hans" || language.notice {pending=language}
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
                Text("No matching languages").foregroundStyle(.secondary)
            }
        }.navigationTitle(Text(verbatim:model.string("language").isEmpty ? "Language":model.string("language")))
        .searchable(text:$query,prompt:"Search languages")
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
                            Button("是"){model.selectKun(true);meme=true}.buttonStyle(.borderedProminent)
                            Button("否"){model.selectKun(false);meme=false}.buttonStyle(.bordered)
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

import Foundation
import SwiftUI
import UserNotifications

enum AppSection: Hashable { case pantry, recipes }
enum ChristmasTurkey {
    static func season(_ now:Date=Date())->Int? {
        var calendar=Calendar(identifier:.gregorian);calendar.timeZone = .current
        let c=calendar.dateComponents([.year,.month,.day],from:now)
        guard let year=c.year, let day=c.day, (2026...9999).contains(year), c.month==12, (24...25).contains(day) else{return nil}
        return year
    }
    static func copy(_ locale:String)->(title:String,greeting:String,unlocked:String) {
        if locale=="zh-Hant" || locale=="yue" {return ("聖誕火雞","聖誕快樂！這隻火雞不是食材。","已解鎖 · 聖誕訪客")}
        if locale.hasPrefix("zh") {return ("圣诞火鸡","圣诞快乐！这只火鸡不是食材。","已解锁 · 圣诞访客")}
        if locale.hasPrefix("ja") {return ("クリスマスの七面鳥","メリークリスマス！この七面鳥は食材ではありません。","解除済み · クリスマスの来客")}
        if locale.hasPrefix("ko") {return ("크리스마스 칠면조","메리 크리스마스! 이 칠면조는 식재료가 아닙니다.","해금 · 크리스마스 손님")}
        return ("Christmas Turkey","Merry Christmas! This turkey is not an ingredient.","Unlocked · Christmas visitor")
    }
}
enum NewYearSchedule {
    static func components()->DateComponents {
        var date=DateComponents()
        date.calendar=Calendar(identifier:.gregorian)
        date.month=1;date.day=1;date.hour=0;date.minute=0;date.second=0
        return date
    }
}
@MainActor
final class FridgeModel: ObservableObject {
    let data: CatalogData
    let localization: Localizations
    let index: CatalogIndex
    let languageOrder:[LanguageOption]
    let initializationError: String?
    @Published var pantry:Set<String>
    @Published var tab:AppSection
    @Published var mode:RecommendationMode = .inverse
    @Published var country=""
    @Published var category=""
    @Published var maxMinutes=0
    @Published var localeChoice:String
    @Published var kun:Bool
    @Published var theme:String
    @Published var query=""
    @Published var searchError:String? = nil
    @Published var showAbout=false
    @Published private(set) var newYearEnabled = UserDefaults.standard.bool(forKey:"fridge.newYearEnabled.v1")
    @Published private(set) var newYearError = false
    @Published private(set) var newYearRequestInProgress = false
    private static let newYearID = "fridge.new-year.annual.v1"
    private static let newYearCopy: [String:[String]] = {
        guard let url=Bundle.main.url(forResource:"newyear-copy",withExtension:"json"),
              let data=try? Data(contentsOf:url),
              let copy=try? JSONDecoder().decode([String:[String]].self,from:data) else {return [:]}
        return copy
    }()
    var newYearText: (title:String,body:String,setting:String) {
        let id=locale.lowercased()
        let lang:String
        if id.hasPrefix("yue") {lang="yue"}
        else if id.hasPrefix("zh-hant") || id.hasPrefix("zh-tw") || id.hasPrefix("zh-hk") {lang="zh-Hant"}
        else if id.hasPrefix("zh") {lang="zh-Hans"}
        else {lang=String(id.split(separator:"-").first ?? "en")}
        let fallback=["🎆 Happy New Year! 🎉","May your fridge be full and your year filled with health, happiness and fulfilled wishes! ❤️","New Year greeting"]
        let candidate=Self.newYearCopy[lang] ?? Self.newYearCopy["en"] ?? fallback
        let values=candidate.count==3 ? candidate : fallback
        return (values[0],values[1],values[2])
    }
    func setNewYearNotifications(_ enabled:Bool) async {
        guard !newYearRequestInProgress else{return}
        newYearRequestInProgress=true
        defer {newYearRequestInProgress=false}
        let center=UNUserNotificationCenter.current()
        newYearError=false
        if !enabled {
            newYearEnabled=false; defaults.set(false,forKey:"fridge.newYearEnabled.v1")
            center.removePendingNotificationRequests(withIdentifiers:[Self.newYearID])
            return
        }
        do {
            let granted=try await center.requestAuthorization(options:[.alert,.sound])
            guard granted else {newYearError=true;return}
            newYearEnabled=true;defaults.set(true,forKey:"fridge.newYearEnabled.v1")
            await refreshNewYearNotification()
        } catch {newYearError=true}
    }
    func refreshNewYearNotification() async {
        guard newYearEnabled else{return}
        let center=UNUserNotificationCenter.current()
        let status=await center.notificationSettings().authorizationStatus
        guard status == .authorized || status == .provisional || status == .ephemeral else {
            newYearEnabled=false;newYearError=true;defaults.set(false,forKey:"fridge.newYearEnabled.v1")
            center.removePendingNotificationRequests(withIdentifiers:[Self.newYearID]);return
        }
        let text=newYearText,content=UNMutableNotificationContent()
        let pending=await center.pendingNotificationRequests()
        if pending.contains(where: {$0.identifier==Self.newYearID && $0.content.title==text.title && $0.content.body==text.body && $0.trigger?.repeats==true}) {newYearError=false;return}
        content.title=text.title;content.body=text.body;content.sound = .default
        let trigger=UNCalendarNotificationTrigger(dateMatching:NewYearSchedule.components(),repeats:true)
        do {
            try await center.add(UNNotificationRequest(identifier:Self.newYearID,content:content,trigger:trigger))
            newYearError=false
        } catch {newYearError=true}
    }
    @Published private(set) var christmasTurkeyYear: Int? = {
        let year=UserDefaults.standard.integer(forKey:"fridge.christmasTurkey.v1")
        return (2000...9999).contains(year) ? year : nil
    }()
    func claimChristmasTurkey(now:Date=Date()) {
        guard let year=ChristmasTurkey.season(now), year > (christmasTurkeyYear ?? 0) else{return}
        christmasTurkeyYear=year
        defaults.set(year,forKey:"fridge.christmasTurkey.v1")
    }
    private let defaults=UserDefaults.standard
    private var localizedSearchCacheKey=""
    private var localizedSearchCache:[String:[String]]=[:]
    // Debug builds can inspect experimental packs in private QA. Release builds
    // never read an unreviewed translation pack even if it is accidentally bundled.
    private let content:ContentLocalizer = {
        let dir=Bundle.main.resourceURL?.appendingPathComponent("content-locales",isDirectory:true)
        #if DEBUG
        return ContentLocalizer(directory:dir,allowUnreviewed:true)
        #else
        return ContentLocalizer(directory:dir)
        #endif
    }()
    private static func read<T:Decodable>(_ name:String,as type:T.Type)->T? {
        guard let url=Bundle.main.url(forResource:name,withExtension:"json"),let bytes=try? Data(contentsOf:url) else{return nil}
        return try? JSONDecoder().decode(type,from:bytes)
    }
    init(){
        let catalog=Self.read("catalog",as:CatalogData.self)
        let locales=Self.read("languages",as:Localizations.self)
        initializationError=catalog == nil || locales == nil ? "The bundled recipe and language data could not be loaded." : nil
        let d=catalog ?? CatalogData(source:SourceInfo(name:"UniTools World Recipes",version:"2.0.0",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",attribution:"UniTools",url:"https://theunitools.com/en/data"),sources:nil,recipes:[],catalog:[])
        let l=locales ?? Localizations(options:[],dictionaries:[:],countryLabels:[:],chineseIngredients:[:],chineseRecipes:[:],inputAliases:[:])
        data=d;localization=l;index=CatalogIndex(d.catalog,aliases:l.inputAliases)
        let middle=l.options.filter{!["en","zh-Hans","zh-Hant"].contains($0.id)}
        languageOrder=l.options.filter{$0.id=="en"}+[.system]+middle+l.options.filter{$0.id=="zh-Hans"}+l.options.filter{$0.id=="zh-Hant"}
        let stored=Set(UserDefaults.standard.stringArray(forKey:"fridge.pantry.v1") ?? []).intersection(d.catalog.map(\.id))
        pantry=stored
        tab=stored.isEmpty ? .pantry:.recipes
        localeChoice=UserDefaults.standard.string(forKey:"fridge.locale") ?? "en"
        kun=UserDefaults.standard.bool(forKey:"fridge.kun")
        theme=UserDefaults.standard.string(forKey:"fridge.theme") ?? "auto"
        #if DEBUG
        // Simulator smoke fixture, never written to the user's data store.
        if ProcessInfo.processInfo.arguments.contains("--qa-sample") {
            pantry=Set(["egg","rice","tomato","milk","bread"])
            tab = .recipes
        }
        if ProcessInfo.processInfo.arguments.contains("--qa-zh") {
            localeChoice = "zh-Hans"
            kun = false
        }
        #endif
    }
    var locale:String {
        let requested=localeChoice=="auto" ? (Locale.preferredLanguages.first ?? "en"):localeChoice
        let input=requested.replacingOccurrences(of:"_",with:"-").lowercased()
        if let exact=localization.options.first(where:{$0.id.lowercased()==input}) {return exact.id}
        if input.hasPrefix("zh") {return ["hant","tw","hk","mo"].contains(where:{input.contains($0)}) ? "zh-Hant":"zh-Hans"}
        let base=input.split(separator:"-").first.map(String.init) ?? "en"
        return localization.dictionaries[base] == nil ? "en":base
    }
    var symbolic:Bool{localization.options.first(where:{$0.id==locale})?.symbolic ?? false}
    var preferredScheme:ColorScheme?{theme=="dark" ? .dark : theme=="light" ? .light:nil}
    var countries:[String]{Array(Set(data.recipes.map(\.country))).sorted()}
    var categories:[String]{Array(Set(data.recipes.map(\.category))).sorted()}
    var ranked:[RankRow]{Ranker.rank(data.recipes,pantry:pantry,mode:mode,filter:RecipeFilter(country:country.isEmpty ? nil:country,category:category.isEmpty ? nil:category,maxMinutes:maxMinutes==0 ? nil:maxMinutes))}
    func string(_ key:String,_ values:[String:Any]=[:],in requested:String?=nil)->String{
        let lang=requested ?? locale
        var value=localization.dictionaries[lang]?[key] ?? localization.dictionaries["en"]?[key] ?? key
        for (k,v) in values {
            let replacement:String
            if lang=="en-x-ai",let bytes=try? JSONSerialization.data(withJSONObject:v,options:[.fragmentsAllowed]),let json=String(data:bytes,encoding:.utf8){replacement=json}
            else{replacement=String(describing:v)}
            value=value.replacingOccurrences(of:"{"+k+"}",with:replacement)
        }
        return value
    }
    func accessible(_ key:String,_ values:[String:Any]=[:])->String{string(key,values,in:symbolic ? "en":nil)}
    func display(_ text:String)->String {locale=="zh-Hans" && kun ? text.replacingOccurrences(of:"鸡",with:"坤"):text}
    var contentLanguageSummary:String { content.summary(locale) }
    var methodWarning:String { content.methodWarning(locale) }
    func canShowMethod(_ steps:[CookingStep])->Bool {content.canShowMethod(steps.map(\.text),locale:locale)}
    func measureText(_ measurement:Ingredient)->String {
        if locale=="en" {return measurement.amount}
        if let raw=measurement.raw,!raw.isEmpty {
            let translated=contentText(raw,kind:"measurement")
            // Only show a translated raw measure if all numerical tokens are retained exactly.
            func numbers(_ value:String)->[String] {
                guard let rx=try? NSRegularExpression(pattern:#"[0-9]+(?:[./][0-9]+)?|[½¼¾⅓⅔⅛⅜⅝⅞]"#) else{return []}
                return rx.matches(in:value,range:NSRange(value.startIndex...,in:value)).compactMap{Range($0.range,in:value).map{String(value[$0])}}
            }
            if translated.status != "unavailable",numbers(raw)==numbers(translated.text) {return translated.text}
            if measurement.quantity==nil && measurement.unit==nil && measurement.note==nil {return content.unavailable(locale)}
        }
        let quantity=measurement.quantity ?? ""
        let unit=measurement.unit ?? ""
        let note=measurement.note ?? ""
        let zh=locale.hasPrefix("zh") || locale=="yue"
        let knownUnits=["g":"克","kg":"千克","ml":"毫升","l":"升","tsp":"茶匙","tbsp":"汤匙","cup":"杯","piece":"个","oz":"盎司","lb":"磅"]
        let parts=[quantity,unit,note].enumerated().compactMap { idx,value -> String? in
            guard !value.isEmpty else{return nil}
            if idx==0,value.range(of:#"^[0-9\s\p{P}½¼¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘]+$"#,options:.regularExpression) != nil {return value}
            if idx==1,zh,let known=knownUnits[value.lowercased()] {return locale=="zh-Hant" ? known.replacingOccurrences(of:"个",with:"個").replacingOccurrences(of:"汤",with:"湯").replacingOccurrences(of:"盎司",with:"盎司"):known}
            let local=contentText(value,kind:"measurement")
            return local.status=="unavailable" ? nil:local.text
        }
        // If any unit, quantity or note is unavailable, do not expose an incomplete measure.
        if parts.count != [quantity,unit,note].filter({!$0.isEmpty}).count {return content.unavailable(locale)}
        return parts.joined(separator:" ")
    }
    func contentText(_ value:String, curated:String?=nil, kind:String="name")->LocalizedRecipeText {
        content.render(value,locale:locale,curated:curated,kind:kind)
    }
    func ingredientText(_ id:String,_ original:String)->LocalizedRecipeText {
        let curated=locale=="zh-Hans" ? localization.chineseIngredients[id]:nil
        let result=contentText(original,curated:curated)
        return LocalizedRecipeText(original:result.original,text:display(result.text),status:result.status)
    }
    func recipeText(_ recipe:Recipe)->LocalizedRecipeText {
        let curated=locale=="zh-Hans" ? localization.chineseRecipes[recipe.id]:nil
        let result=contentText(recipe.name,curated:curated)
        return LocalizedRecipeText(original:result.original,text:display(result.text),status:result.status)
    }
    func ingredientName(_ id:String,_ fallback:String)->String { ingredientText(id,fallback).text }
    func recipeName(_ recipe:Recipe)->String { recipeText(recipe).text }
    func countryName(_ name:String)->String{localization.countryLabels[locale]?[name] ?? name}
    func selectLanguage(_ id:String){localeChoice=id;defaults.set(id,forKey:"fridge.locale")}
    func selectKun(_ value:Bool){kun=value;defaults.set(value,forKey:"fridge.kun");selectLanguage("zh-Hans")}
    func setTheme(_ value:String){guard ["auto","light","dark"].contains(value) else{return};theme=value;defaults.set(value,forKey:"fridge.theme")}
    func toggleTheme(current:ColorScheme){setTheme(current == .dark ? "light":"dark")}
    func savePantry(){defaults.set(pantry.sorted(),forKey:"fridge.pantry.v1")}
    func add(_ id:String){guard index.byID[id] != nil else{return};pantry.insert(id);savePantry();query="";searchError=nil}
    func remove(_ id:String){pantry.remove(id);savePantry()}
    func clear(){pantry.removeAll();savePantry()}
    func sample(){pantry=Set(["egg","rice","tomato","milk","bread"]);savePantry();tab = .recipes}
    var pantryRows:[CatalogItem]{pantry.sorted().compactMap{index.byID[$0]}}
    private func contentSearchKey(_ value:String)->String {
        value.precomposedStringWithCompatibilityMapping.lowercased().trimmingCharacters(in:.whitespacesAndNewlines).replacingOccurrences(of:"\\s+",with:" ",options:.regularExpression)
    }
    private func localizedHits(_ query:String)->[(item:CatalogItem,score:Int)] {
        let q=contentSearchKey(query)
        guard !q.isEmpty,locale != "en" else{return []}
        let cacheKey=locale+":"+String(kun)
        if localizedSearchCacheKey != cacheKey {
            localizedSearchCacheKey=cacheKey
            localizedSearchCache=Dictionary(uniqueKeysWithValues:data.catalog.map { item in
                let curated=locale=="zh-Hans" ? localization.chineseIngredients[item.id]:nil
                let base=contentText(item.name,curated:curated,kind:"base")
                let label=ingredientText(item.id,item.name)
                let labels=[label.status=="unavailable" ? "":label.text,base.status=="unavailable" ? "":display(base.text),item.name].map(contentSearchKey)
                return (item.id,labels)
            })
        }
        return data.catalog.compactMap { item in
            let score=(localizedSearchCache[item.id] ?? []).map { text in
                text==q ? 4:text.hasPrefix(q) ? 3:text.contains(q) ? 1:0
            }.max() ?? 0
            return score>0 ? (item,score):nil
        }.sorted { a,b in
            if a.score != b.score{return a.score>b.score}
            if a.item.count != b.item.count{return a.item.count>b.item.count}
            return a.item.id<b.item.id
        }
    }
    func suggestions(_ query:String)->[CatalogItem]{
        let limit=query.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty ? 5:12
        // Localized labels are lookup keys only. They never replace canonical
        // IDs, quantities or the original English/alias lookup path.
        let original=index.search(query,limit:limit)
        let localized=localizedHits(query).map(\.item)
        var seen:Set<String>=[]
        return Array((localized+original).filter{!pantry.contains($0.id) && seen.insert($0.id).inserted}.prefix(limit))
    }
    func submitIngredient(){
        let q=query.trimmingCharacters(in:.whitespacesAndNewlines)
        let zh=q.precomposedStringWithCompatibilityMapping.replacingOccurrences(of:"坤",with:"鸡")
        if locale=="zh-Hans" {
            if zh=="鸡" || zh=="鸡肉" {add("chicken");return}
            if zh=="鸡蛋"{add("egg");return}
            let hits=localization.chineseIngredients.filter{$0.value==zh && index.byID[$0.key] != nil}
            if hits.count==1,let id=hits.first?.key{add(id);return}
        }
        if let id=index.exact(q){add(id);return}
        let localExact=localizedHits(q).filter{$0.score==4}
        if localExact.count==1{add(localExact[0].item.id);return}
        if localExact.count>1{searchError=string("choose");return}
        let hits=suggestions(q)
        if hits.count==1{add(hits[0].id);return}
        searchError=string(hits.isEmpty ? "notFound":"choose")
    }
}

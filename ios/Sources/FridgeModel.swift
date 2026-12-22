import Foundation
import SwiftUI

enum AppSection: Hashable { case pantry, recipes }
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
    private let defaults=UserDefaults.standard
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
        var middle=l.options.filter{!["en","zh-Hans","zh-Hant"].contains($0.id)};middle.shuffle()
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
    func ingredientName(_ id:String,_ fallback:String)->String {
        if locale=="zh-Hans",let name=localization.chineseIngredients[id]{return display(name)}
        return fallback
    }
    func recipeName(_ recipe:Recipe)->String {
        if locale=="zh-Hans",let name=localization.chineseRecipes[recipe.id]{return display(name)}
        return recipe.name
    }
    func countryName(_ name:String)->String{localization.countryLabels[locale]?[name] ?? name}
    func selectLanguage(_ id:String){localeChoice=id;defaults.set(id,forKey:"fridge.locale")}
    func selectKun(_ value:Bool){kun=value;defaults.set(value,forKey:"fridge.kun");selectLanguage("zh-Hans")}
    func toggleTheme(current:ColorScheme){theme=current == .dark ? "light":"dark";defaults.set(theme,forKey:"fridge.theme")}
    func savePantry(){defaults.set(pantry.sorted(),forKey:"fridge.pantry.v1")}
    func add(_ id:String){guard index.byID[id] != nil else{return};pantry.insert(id);savePantry();query="";searchError=nil}
    func remove(_ id:String){pantry.remove(id);savePantry()}
    func clear(){pantry.removeAll();savePantry()}
    func sample(){pantry=Set(["egg","rice","tomato","milk","bread"]);savePantry();tab = .recipes}
    var pantryRows:[CatalogItem]{pantry.sorted().compactMap{index.byID[$0]}}
    func suggestions(_ query:String)->[CatalogItem]{
        let limit=query.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty ? 5:12
        let q=query.precomposedStringWithCompatibilityMapping.trimmingCharacters(in:.whitespacesAndNewlines).replacingOccurrences(of:"坤",with:"鸡")
        var ordered=index.search(query,limit:limit)
        if locale=="zh-Hans" && !q.isEmpty {
            let localized=localization.chineseIngredients.filter{$0.value.contains(q) && index.byID[$0.key] != nil}.sorted{ a,b in
                let exactA=a.value==q,exactB=b.value==q
                if exactA != exactB {return exactA}
                let prefixA=a.value.hasPrefix(q),prefixB=b.value.hasPrefix(q)
                if prefixA != prefixB{return prefixA}
                return (index.byID[a.key]?.count ?? 0)>(index.byID[b.key]?.count ?? 0)
            }.compactMap{index.byID[$0.key]}
            var seen:Set<String>=[]
            ordered=Array((localized+ordered).filter{seen.insert($0.id).inserted}.prefix(limit))
        }
        return ordered.filter{!pantry.contains($0.id)}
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
        let hits=suggestions(q)
        if hits.count==1{add(hits[0].id);return}
        searchError=string(hits.isEmpty ? "notFound":"choose")
    }
}

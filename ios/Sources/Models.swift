import Foundation

struct Ingredient: Codable, Hashable, Identifiable {
    let id: String; let name: String
    let quantity: String?; let unit: String?; let note: String?; let raw:String?
    var amount: String { raw ?? [quantity, unit, note].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " ") }
}
struct CookingStep: Codable, Hashable { let text: String; let minutes: Int? }
struct RecipeSource: Codable, Hashable {
    let name: String?; let url: String?; let license: String?; let attribution: String?
    let historyUrl:String?; let machineTranslated:Bool?
}
struct CatalogItem: Codable, Hashable, Identifiable {
    let id: String; let name: String; let aliases: [String]; let count: Int
}
struct GuidanceLink:Codable, Hashable {let name:String;let url:String;let icon:String?}
struct RecipeGuidance:Codable,Hashable {
    let videoTitle:String;let videoNote:String;let videoLinks:[GuidanceLink];let curated:GuidanceLink?
    let safetyTitle:String;let allergyText:String;let safetyNotes:[String];let sourceTitle:String;let sources:[GuidanceLink]
}
struct Recipe: Codable, Hashable, Identifiable {
    let id: String; let name: String; let country: String; let category: String
    let minutes: Int?; let diets: [String]; let ingredients: [Ingredient]
    let measurements: [Ingredient]?; let servings: String?
    let steps: [CookingStep]?; let source: RecipeSource?
    let guidanceEn:RecipeGuidance?;let guidanceZh:RecipeGuidance?
}
struct SourceInfo: Codable { let name: String; let version: String; let license: String; let licenseUrl: String; let attribution: String; let url: String }
struct CatalogData: Codable { let source: SourceInfo; let sources: [SourceInfo]?; let recipes: [Recipe]; let catalog: [CatalogItem] }
struct LanguageOption: Codable, Hashable, Identifiable {
    let id: String; let name: String; let search: String; let notice: Bool; let symbolic: Bool; let featured: Bool
    static let system = LanguageOption(id:"auto", name:"System default", search:"system auto default", notice:false,symbolic:false,featured:false)
}
struct Localizations: Codable {
    let options: [LanguageOption]; let dictionaries: [String:[String:String]]
    let countryLabels: [String:[String:String]]
    let chineseIngredients: [String:String]; let chineseRecipes: [String:String]
    let inputAliases: [String:String]
}
struct RecipeFilter: Codable, Equatable {
    var country: String? = nil; var category: String? = nil; var maxMinutes: Int? = nil
}
struct RankRow: Identifiable {
    let recipe: Recipe; let total: Int; let matched: Int
    let have: [Ingredient]; let missing: [Ingredient]
    var id: String { recipe.id }
    var compatibility: Double { Double(matched)/Double(total) }
    var disappointment: Double { Double(missing.count)/Double(total) }
}
enum RecommendationMode: String, Codable, CaseIterable { case inverse, normal }
enum Ranker {
    static func rank(_ recipes:[Recipe], pantry:Set<String>, mode:RecommendationMode, filter:RecipeFilter) -> [RankRow] {
        guard !pantry.isEmpty else { return [] }
        return recipes.filter { recipe in
            (filter.country == nil || filter.country == recipe.country) &&
            (filter.category == nil || filter.category == recipe.category) &&
            (filter.maxMinutes == nil || ((recipe.minutes ?? 0)>0 && (recipe.minutes ?? 0)<=filter.maxMinutes!))
        }.compactMap { recipe -> RankRow? in
            // Match the JavaScript Map semantics: keep first insertion position,
            // but use the final label if duplicate canonical IDs occur.
            var order:[String]=[], unique:[String:Ingredient]=[:]
            for ingredient in recipe.ingredients {
                if unique[ingredient.id] == nil { order.append(ingredient.id) }
                unique[ingredient.id]=ingredient
            }
            let all=order.compactMap{unique[$0]}
            guard !all.isEmpty else { return nil }
            let have=all.filter{pantry.contains($0.id)}, missing=all.filter{!pantry.contains($0.id)}
            return RankRow(recipe:recipe,total:all.count,matched:have.count,have:have,missing:missing)
        }.sorted { a,b in
            let cross=a.matched*b.total-b.matched*a.total
            if cross != 0 { return mode == .normal ? cross>0 : cross<0 }
            let count=mode == .normal ? b.matched-a.matched : b.missing.count-a.missing.count
            if count != 0 { return count<0 }
            return a.recipe.id < b.recipe.id
        }
    }
    static func percentage(_ value:Double)->String {
        let scaled=(value*1000).rounded(.toNearestOrAwayFromZero)/10
        if scaled.rounded() == scaled { return String(Int(scaled))+"%" }
        return String(format:"%.1f%%",locale:Locale(identifier:"en_US_POSIX"),scaled)
    }
}
func normalizeIngredient(_ input:String)->String {
    input.precomposedStringWithCompatibilityMapping.lowercased()
        .trimmingCharacters(in:.whitespacesAndNewlines)
        .replacingOccurrences(of:"[^\\p{L}\\p{N}]+",with:" ",options:.regularExpression)
        .trimmingCharacters(in:.whitespacesAndNewlines)
}
func normalizedLanguage(_ input:String)->String {
    input.decomposedStringWithCompatibilityMapping.lowercased()
        .replacingOccurrences(of:"\\p{M}",with:"",options:.regularExpression)
        .trimmingCharacters(in:.whitespacesAndNewlines)
}
struct CatalogIndex {
    let rows:[CatalogItem]; let byID:[String:CatalogItem]; let keys:[String:Set<String>]
    let normalized:[String:[String]]
    let aliases:[String:String]
    init(_ rows:[CatalogItem],aliases:[String:String]){
        self.rows=rows;self.byID=Dictionary(uniqueKeysWithValues:rows.map{($0.id,$0)})
        self.aliases=aliases
        var n:[String:[String]]=[:], k:[String:Set<String>]=[:]
        for row in rows {
            let keys=[row.id,row.name]+row.aliases
            n[row.id]=keys.map(normalizeIngredient)
            for key in keys { k[normalizeIngredient(key),default:[]].insert(row.id) }
        }
        normalized=n;self.keys=k
    }
    func exact(_ query:String)->String? {
        let q=normalizeIngredient(query)
        guard !q.isEmpty else{return nil}
        if let alias=aliases[q],byID[alias] != nil{return alias}
        if byID[q] != nil{return q}
        if let hits=keys[q],hits.count==1{return hits.first}
        return nil
    }
    func search(_ query:String,limit:Int)->[CatalogItem]{
        let q=normalizeIngredient(query)
        func popular(_ a:CatalogItem,_ b:CatalogItem)->Bool {a.count == b.count ? a.id<b.id : a.count>b.count}
        if q.isEmpty { return Array(rows.sorted(by:popular).prefix(limit)) }
        func score(_ key:String)->Int {
            if key==q{return 4};if key.hasPrefix(q){return 3}
            if key.split(separator:" ").contains(where:{$0.hasPrefix(q)}){return 2}
            return key.contains(q) ? 1:0
        }
        var scored: [(item: CatalogItem, score: Int)] = []
        for row in rows {
            var best = 0
            for key in normalized[row.id] ?? [] {
                best = max(best, score(key))
            }
            if best > 0 { scored.append((item: row, score: best)) }
        }
        scored.sort { a, b in
            if a.score != b.score { return a.score > b.score }
            return popular(a.item, b.item)
        }
        return scored.prefix(limit).map { $0.item }
    }
}

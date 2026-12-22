import Foundation
struct Score:Decodable {let matched:Int;let total:Int}
struct Fixture:Decodable {
    let pantry:[String];let mode:RecommendationMode;let filter:RecipeFilter;let ids:[String];let scores:[Score]
}
@main struct ParityCheck {
    static func main() throws {
        let root=URL(fileURLWithPath:"ios/Generated")
        let data=try JSONDecoder().decode(CatalogData.self,from:Data(contentsOf:root.appendingPathComponent("catalog.json")))
        let language=try JSONDecoder().decode(Localizations.self,from:Data(contentsOf:root.appendingPathComponent("languages.json")))
        let fixtures=try JSONDecoder().decode([Fixture].self,from:Data(contentsOf:root.appendingPathComponent("ranking-fixtures.json")))
        precondition(data.recipes.count==3332 && data.catalog.count==6086 && language.options.count==120)
        precondition(data.recipes.allSatisfy { !($0.steps ?? []).isEmpty && $0.guidanceEn?.videoLinks.count==5 && $0.guidanceZh?.videoLinks.count==5 })
        for f in fixtures {
            let rows=Ranker.rank(data.recipes,pantry:Set(f.pantry),mode:f.mode,filter:f.filter)
            precondition(rows.map(\.id)==f.ids,"Ranking mismatch: \(f.mode) \(f.pantry)")
            for (r,s) in zip(rows,f.scores){ precondition(r.matched==s.matched && r.total==s.total) }
        }
        for option in language.options {precondition(language.dictionaries[option.id]?.count==language.dictionaries["en"]?.count)}
        print("Passed \(fixtures.count) JavaScript/Swift ranking parity checks and 120 language dictionaries.")
    }
}

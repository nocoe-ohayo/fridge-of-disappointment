import Foundation

/// Runs on a macOS CI runner without SwiftUI or iOS signing:
/// swiftc ios/Sources/ContentLocalization.swift ios/Tests/ContentLocalizationCheck.swift -o /tmp/recipe-content-check
/// /tmp/recipe-content-check ios/Generated/content-locales ios/Generated/languages.json
@main
struct ContentLocalizationCheck {
    static func main() throws {
        let args=CommandLine.arguments
        let dir=FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
        defer{try? FileManager.default.removeItem(at:dir)}
        func write(_ name:String,_ object:[String:Any]) throws {
            let bytes=try JSONSerialization.data(withJSONObject:object)
            try bytes.write(to:dir.appendingPathComponent(name))
        }
        try write("locales.json",["schemaVersion":1,"locales":[
            "en":["base":"en","mode":"source"],
            "zh-Hans":["base":"zh-Hans","mode":"translation"],
            "style":["base":"zh-Hans","mode":"style","suffix":"☆"],
            "bin":["base":"en","mode":"symbolic","transform":"binary"],
            "rare":["base":"en","mode":"unsupported"],
            "missing":["base":"ja","mode":"translation"]
        ]])
        try write("manifest.json",["schemaVersion":1,"sourceSha256":"test","packs":["zh-Hans":["entries":2],"ja":["entries":1]]])
        try write("zh-Hans.json",["schemaVersion":1,"locale":"zh-Hans","sourceSha256":"test","entries":["Chicken":"鸡肉","Boil for 5 minutes.":"煮五分钟。"]])
        try write("ja.json",["schemaVersion":1,"locale":"ja","sourceSha256":"wrong","entries":["Chicken":"鶏肉"]])
        let localizer=ContentLocalizer(directory:dir,allowUnreviewed:true)
        let production=ContentLocalizer(directory:dir)
        assert(production.render("Chicken",locale:"zh-Hans").status=="unavailable")
        assert(!production.canShowMethod(["Boil for 5 minutes."],locale:"zh-Hans"))
        assert(!production.canShowMethod(["Boil for 5 minutes."],locale:"style"))
        assert(localizer.render("Chicken",locale:"en").text=="Chicken")
        assert(localizer.render("Chicken",locale:"zh-Hans")==LocalizedRecipeText(original:"Chicken",text:"鸡肉",status:"machine"))
        assert(localizer.render("Boil for 5 minutes.",locale:"style",kind:"step").text=="煮五分钟。")
        assert(localizer.render("Chicken",locale:"style").text=="鸡肉☆")
        assert(localizer.render("Other",locale:"zh-Hans").status=="unavailable")
        assert(localizer.render("Other",locale:"zh-Hans").text=="暂无译文")
        assert(localizer.render("其他",locale:"zh-Hans").text=="其他")
        assert(localizer.canShowMethod(["Boil for 5 minutes."],locale:"zh-Hans"))
        assert(!localizer.canShowMethod(["Boil for 5 minutes.","Unknown direction"],locale:"zh-Hans"))
        assert(!localizer.canShowMethod(["Boil"],locale:"bin"))
        assert(localizer.render("Chicken",locale:"missing").text != "Chicken") // mismatched hash must not disclose source
        assert(localizer.render("Chicken",locale:"rare").status=="unavailable")
        let binary=localizer.render("A",locale:"bin")
        assert(binary.original=="A" && binary.text=="01000001")
        assert(localizer.render("2 tsp",locale:"bin",kind:"measurement").text=="2 tsp")
        assert(RecipeContentTransforms.apply("base64","Egg")=="RWdn")
        assert(RecipeContentTransforms.apply("hex","Egg")=="45 67 67")
        assert(RecipeContentTransforms.apply("leet","Egg")=="366")
        assert(RecipeContentTransforms.apply("morse","egg") == ". --. --.")
        assert(RecipeContentTransforms.apply("sga","a")=="ᔑ")
        assert(RecipeContentTransforms.apply("braille","m")=="⠍")
        assert(RecipeContentTransforms.apply("silent","Boil")=="Boil")
        assert(RecipeContentTransforms.apply("token","Bread")=="[15]")
        if args.count>2 {
            let resourceDir=URL(fileURLWithPath:args[1])
            let config=try JSONSerialization.jsonObject(with:Data(contentsOf:resourceDir.appendingPathComponent("locales.json"))) as! [String:Any]
            let table=config["locales"] as! [String:Any]
            let languages=try JSONSerialization.jsonObject(with:Data(contentsOf:URL(fileURLWithPath:args[2]))) as! [String:Any]
            let options=languages["options"] as! [[String:Any]]
            assert(Set(options.compactMap{$0["id"] as? String})==Set(table.keys))
            let generated=ContentLocalizer(directory:resourceDir)
            for id in table.keys {assert(!generated.render("Egg",locale:id).original.isEmpty)}
        }
        print("Content localization checks passed.")
    }
}

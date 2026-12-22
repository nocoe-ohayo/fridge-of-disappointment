import Foundation

/// Recipe-localization resources are generated offline. The original catalog
/// is never modified, and only the currently selected base dictionary is held.
struct ContentLocaleMapping: Codable {
    let base: String
    let mode: String
    let transform: String?
    var suffix: String? = nil
}
struct ContentLocaleConfiguration: Decodable {
    let schemaVersion: Int
    let locales: [String:ContentLocaleMapping]
}
struct ContentLocaleManifest: Decodable {
    struct Pack: Decodable { let entries: Int }
    let schemaVersion: Int
    let sourceSha256: String
    let packs: [String:Pack]
}
struct ContentLocalePack: Decodable {
    let schemaVersion: Int
    let locale: String
    let sourceSha256: String
    let entries: [String:String]
}
struct LocalizedRecipeText: Equatable {
    let original: String
    let text: String
    /// 'original', 'machine', 'approximate', 'symbolic', 'unavailable'
    let status: String
    var differs: Bool { original != text }
}
final class ContentLocalizer {
    private let directory: URL?
    private let config: ContentLocaleConfiguration?
    private let manifest: ContentLocaleManifest?
    private var loadedBase: String?
    private var loadedPack: ContentLocalePack?
    init(directory: URL?) {
        self.directory=directory
        config=Self.read(directory?.appendingPathComponent("locales.json"),ContentLocaleConfiguration.self)
        manifest=Self.read(directory?.appendingPathComponent("manifest.json"),ContentLocaleManifest.self)
    }
    private static func read<T:Decodable>(_ url:URL?, _ type:T.Type)->T? {
        guard let url=url,let bytes=try? Data(contentsOf:url) else{return nil}
        return try? JSONDecoder().decode(type,from:bytes)
    }
    func mapping(_ locale:String)->ContentLocaleMapping {
        if config?.schemaVersion==1,let value=config?.locales[locale] {return value}
        if locale=="en" {return ContentLocaleMapping(base:"en",mode:"source",transform:nil)}
        return ContentLocaleMapping(base:locale,mode:"translation",transform:nil)
    }
    private func pack(_ base:String)->ContentLocalePack? {
        if loadedBase==base {return loadedPack}
        loadedBase=base;loadedPack=nil
        guard let manifest=manifest,manifest.schemaVersion==1,manifest.packs[base] != nil,
              let p=Self.read(directory?.appendingPathComponent(base+".json"),ContentLocalePack.self),
              p.schemaVersion==1,p.locale==base,p.sourceSha256==manifest.sourceSha256,
              p.entries.count==manifest.packs[base]?.entries else{return nil}
        loadedPack=p;return p
    }
    func render(_ original:String, locale:String, curated:String?=nil, kind:String="name")->LocalizedRecipeText {
        let m=mapping(locale)
        if m.mode=="unsupported" {return LocalizedRecipeText(original:original,text:original,status:"unavailable")}
        let text:String, status:String
        if m.base=="en" || m.mode=="source" {
            text=original;status="original"
        } else if let value=pack(m.base)?.entries[original],!value.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty {
            text=value;status="machine"
        } else if let curated=curated,!curated.isEmpty {
            text=curated;status="approximate"
        } else {text=original;status="unavailable"}
        if m.mode=="symbolic",kind != "measurement",kind != "base",let transform=m.transform,
           let result=RecipeContentTransforms.apply(transform,text) {
            return LocalizedRecipeText(original:original,text:result,status:"symbolic")
        }
        let finalStatus=status=="unavailable" ? status:((m.mode=="style" || m.mode=="approximate" || m.mode=="symbolic") ? "approximate":status)
        let display=kind=="name" && m.mode=="style" ? text+(m.suffix ?? ""):text
        return LocalizedRecipeText(original:original,text:display,status:finalStatus)
    }
    func summary(_ locale:String)->String {
        let m=mapping(locale),zh=locale.hasPrefix("zh") || locale=="yue"
        if m.mode=="unsupported" {return zh ? "此语言暂无食谱翻译，显示源文。":"Recipe translation is unavailable in this language. Source text is shown."}
        if m.mode=="symbolic" {return zh ? "文字编码/彩蛋显示，非真正翻译；烹饪请核对源文。":"Experimental encoding, not a translation; use the readable source when cooking."}
        if m.mode=="style" {return zh ? "语言彩蛋仅修饰显示名称。步骤使用基础语言或原文，请核对原文。":"Stylistic names only; cooking directions use the base language or source. Compare the readable original."}
        if m.mode=="approximate" {return zh ? "食谱内容使用近似语言或原文，并非该语言的专业翻译。":"Recipe content uses an approximate base language or source text, not a verified translation."}
        if m.base=="en" || m.mode=="source" {return "Original source recipe text."}
        if pack(m.base)==nil {return zh ? "食谱语言包不可用或不完整，未翻译内容显示原文。":"Recipe translation pack unavailable or incomplete. Original source text is shown where needed."}
        return zh ? "食谱为离线机器翻译；未翻译内容保留原文，烹饪请核对源文。":"Offline machine translation. Untranslated content remains in the source language; verify original directions before cooking."
    }

}

enum RecipeContentTransforms {
    private static func map(_ input:String,_ values:[String:String],fold:Bool=true)->String {
        input.unicodeScalars.map { scalar in let s=String(scalar);return values[s] ?? (fold ? values[s.lowercased()] : nil) ?? s }.joined()
    }
    private static func letters(_ chars:String,_ values:[String])->[String:String] {
        Dictionary(uniqueKeysWithValues:zip(chars.map(String.init),values))
    }
    private static let inverted=letters("abcdefghijklmnopqrstuvwxyz",["ɐ","q","ɔ","p","ǝ","ɟ","ƃ","ɥ","ᴉ","ɾ","ʞ","l","ɯ","u","o","d","b","ɹ","s","ʇ","n","ʌ","ʍ","x","ʎ","z"]).merging(
        letters("ABCDEFHIJKLMNOPQRSTUVWXYZ!?.,'()[]{}",["∀","ᙠ","Ɔ","◖","Ǝ","Ⅎ","H","I","ſ","⋊","˥","W","N","O","Ԁ","Ό","ᴚ","S","⊥","∩","Λ","M","X","⅄","Z","¡","¿","˙","'",",",")","(","]","[","}","{"]) ){a,_ in a}
    private static let galactic=letters("abcdefghijklmnopqrstuvwxyz",["ᔑ","ʖ","ᓵ","↸","ᒷ","⎓","⊣","⍑","╎","⋮","ꖌ","ꖎ","ᒲ","リ","𝙹","!¡","ᑑ","∷","ᓭ","ℸ","⚍","⍊","∴","˙/","ǁ","⨅"])
    private static let morse=letters("0123456789abcdefghijklmnopqrstuvwxyz.,?!'-/:()",["-----",".----","..---","...--","....-",".....","-....","--...","---..","----.",".-","-...","-.-.","-..",".","..-.","--.","....","..",".---","-.-",".-..","--","-.","---",".--.","--.-",".-.","...","-","..-","...-",".--","-..-","-.--","--..",".-.-.-","--..--","..--..","-.-.--",".----.","-....-","-..-.","---...","-.--.","-.--.-"])
    private static let braille=letters("abcdefghijklmnopqrstuvwxyz",["⠁","⠃","⠉","⠙","⠑","⠋","⠛","⠓","⠊","⠚","⠅","⠇","⠍","⠝","⠕","⠏","⠟","⠗","⠎","⠞","⠥","⠧","⠺","⠭","⠽","⠵"])
    private static let punct:[String:String]=[".":"⠲",",":"⠂","?":"⠦","!":"⠖",":":"⠒",";":"⠆"]
    private static let hiero=letters("abcdefghijklmnopqrstuvwxyz",["𓄿","𓃀","𓎡","𓂧","𓇋","𓆑","𓎼","𓉔","𓇋","𓆓","𓎡","𓃭","𓅓","𓈖","𓅱","𓊪","𓈎","𓂋","𓋴","𓏏","𓅱","𓆑","𓅱","𓎡𓋴","𓇌","𓊃"])
    private static let cuneiform=letters("abcdefghijklmnopqrstuvwxyz",["𒀀","𒁀","𒅗","𒁕","𒂊","𒉺","𒂵","𒄩","𒄿","𒍝","𒅗","𒆷","𒈠","𒈾","𒌑","𒉺","𒅗","𒊏","𒊓","𒋫","𒌋","𒁀","𒌋","𒅗𒊓","𒄿","𒍝"])
    private static let leet=["a":"4","b":"8","e":"3","g":"6","i":"1","l":"1","o":"0","s":"5","t":"7","z":"2"]
    private static let martian=["火":"吙","星":"煋","文":"攵","食":"飠","库":"庫","谱":"譜","加":"伽","搜":"蒐","索":"鎍","选":"選","已":"巳","有":"洧","用":"苚","没":"莈","找":"扌戈","的":"嘚","你":"伱","无":"無","个":"嗰","可":"岢","查":"査","开":"開","关":"関","语":"語","言":"訁","是":"昰","时":"埘","间":"間","数":"數","据":"據","网":"網","请":"請","这":"這","为":"為","与":"與","后":"後","会":"會","们":"們","现":"現","应":"應","页":"頁","还":"還","需":"繻","要":"崾","同":"茼","作":"莋","对":"對","况":"況","国":"囯","区":"區","书":"書","点":"點","试":"試","全":"铨","部":"蔀","清":"淸","空":"涳","缺":"蒛","少":"尐","配":"蓜","合":"詥","看":"瞅","阅":"閱","显":"顯","示":"礻","设":"設","置":"寘","存":"侟","储":"儲","机":"機","载":"載","更":"莄","新":"薪","本":"夲","版":"蝂","名":"佲","称":"稱","保":"葆","留":"畱","饭":"飯","饮":"飲","汤":"湯","面":"麵","包":"苞","菜":"埰","甜":"甛","味":"菋","钟":"鈡","分":"汾","小时":"尐埘","完":"琓","成":"晟"]
    private static let ipa_uk=["about":"əˈbaʊt","add":"æd","adjust":"əˈdʒʌst","all":"ɔːl","any":"ˈeni","application":"ˌæplɪˈkeɪʃən","available":"əˈveɪləbəl","bread":"bred","breakfast":"ˈbrekfəst","check":"tʃek","choose":"tʃuːz","clear":"klɪə","country":"ˈkʌntri","data":"ˈdeɪtə","dataset":"ˈdeɪtəset","dessert":"dɪˈzɜːt","done":"dʌn","download":"ˌdaʊnˈləʊd","drink":"drɪŋk","filters":"ˈfɪltəz","github":"ˈɡɪthʌb","id":"ˌaɪˈdiː","ids":"ˌaɪˈdiːz","in":"ɪn","ingredient":"ɪnˈɡriːdiənt","ingredients":"ɪnˈɡriːdiənts","language":"ˈlæŋɡwɪdʒ","main":"meɪn","matched":"mætʃt","matches":"ˈmætʃɪz","meal":"miːl","missing":"ˈmɪsɪŋ","no":"nəʊ","none":"nʌn","not":"nɒt","open":"ˈəʊpən","pantry":"ˈpæntri","ranking":"ˈræŋkɪŋ","recipe":"ˈresɪpi","recipes":"ˈresɪpiz","remove":"rɪˈmuːv","required":"rɪˈkwaɪəd","salad":"ˈsæləd","sauce":"sɔːs","search":"sɜːtʃ","see":"siː","selected":"sɪˈlektɪd","show":"ʃəʊ","side":"saɪd","snack":"snæk","soup":"suːp","stored":"stɔːd","switch":"swɪtʃ","system":"ˈsɪstəm","time":"taɪm","try":"traɪ","version":"ˈvɜːʃən","view":"vjuː","your":"jɔː","a":"ə","account":"əˈkaʊnt","allergy":"ˈælədʒi","an":"ən","and":"ənd","app":"æp","below":"bɪˈləʊ","by":"baɪ","color":"ˈkʌlə","countries":"ˈkʌntriz","default":"dɪˈfɔːlt","device":"dɪˈvaɪs","do":"duː","empty":"ˈempti","for":"fɔː","found":"faʊnd","from":"frɒm","have":"hæv","hours":"ˈaʊəz","how":"haʊ","internet":"ˈɪntənet","is":"ɪz","items":"ˈaɪtəmz","license":"ˈlaɪsəns","manually":"ˈmænjuəli","many":"ˈmeni","matching":"ˈmætʃɪŋ","min":"mɪn","mode":"məʊd","more":"mɔː","names":"neɪmz","newer":"ˈnjuːə","nutrition":"njuːˈtrɪʃən","on":"ɒn","only":"ˈəʊnli","or":"ɔː","ranked":"ræŋkt","release":"rɪˈliːs","results":"rɪˈzʌlts","retain":"rɪˈteɪn","sample":"ˈsɑːmpəl","sections":"ˈsekʃənz","source":"sɔːs","the":"ðə","their":"ðeə","theme":"θiːm","this":"ðɪs","to":"tuː","type":"taɪp","update":"ʌpˈdeɪt","updates":"ˈʌpdeɪts","with":"wɪð","you":"juː"]
    private static let ipa_us=["about":"əˈbaʊt","add":"æd","adjust":"əˈdʒʌst","all":"ɔːl","any":"ˈeni","application":"ˌæplɪˈkeɪʃən","available":"əˈveɪləbəl","bread":"bred","breakfast":"ˈbrekfəst","check":"tʃek","choose":"tʃuːz","clear":"klɪr","country":"ˈkʌntri","data":"ˈdeɪtə","dataset":"ˈdeɪtəset","dessert":"dɪˈzɝt","done":"dʌn","download":"ˌdaʊnˈloʊd","drink":"drɪŋk","filters":"ˈfɪltərz","github":"ˈɡɪthʌb","id":"ˌaɪˈdiː","ids":"ˌaɪˈdiːz","in":"ɪn","ingredient":"ɪnˈɡriːdiənt","ingredients":"ɪnˈɡriːdiənts","language":"ˈlæŋɡwɪdʒ","main":"meɪn","matched":"mætʃt","matches":"ˈmætʃɪz","meal":"miːl","missing":"ˈmɪsɪŋ","no":"noʊ","none":"nʌn","not":"nɑt","open":"ˈoʊpən","pantry":"ˈpæntri","ranking":"ˈræŋkɪŋ","recipe":"ˈresɪpi","recipes":"ˈresɪpiz","remove":"rɪˈmuːv","required":"rɪˈkwaɪərd","salad":"ˈsæləd","sauce":"sɔs","search":"sɝtʃ","see":"siː","selected":"sɪˈlektɪd","show":"ʃoʊ","side":"saɪd","snack":"snæk","soup":"suːp","stored":"stɔrd","switch":"swɪtʃ","system":"ˈsɪstəm","time":"taɪm","try":"traɪ","version":"ˈvɝʒən","view":"vjuː","your":"jʊr","a":"ə","account":"əˈkaʊnt","allergy":"ˈælərdʒi","an":"ən","and":"ənd","app":"æp","below":"bɪˈloʊ","by":"baɪ","color":"ˈkʌlər","countries":"ˈkʌntriz","default":"dɪˈfɔːlt","device":"dɪˈvaɪs","do":"duː","empty":"ˈempti","for":"fɔr","found":"faʊnd","from":"frəm","have":"hæv","hours":"ˈaʊərz","how":"haʊ","internet":"ˈɪntərˌnɛt","is":"ɪz","items":"ˈaɪtəmz","license":"ˈlaɪsəns","manually":"ˈmænjuəli","many":"ˈmeni","matching":"ˈmætʃɪŋ","min":"mɪn","mode":"moʊd","more":"mɔr","names":"neɪmz","newer":"ˈnuər","nutrition":"nuˈtrɪʃən","on":"ɑn","only":"ˈoʊnli","or":"ɔr","ranked":"ræŋkt","release":"rɪˈliːs","results":"rɪˈzʌlts","retain":"rɪˈteɪn","sample":"ˈsæmpəl","sections":"ˈsekʃənz","source":"sɔrs","the":"ðə","their":"ðɛr","theme":"θiːm","this":"ðɪs","to":"tuː","type":"taɪp","update":"ʌpˈdeɪt","updates":"ˈʌpdeɪts","with":"wɪð","you":"juː"]
    private static let tokenWords=["<pad>","<unk>","<bos>","<eos>"," ",",",".","/","About","Add","Adjust","All","Any","Application","Available","Bread","Breakfast","Check","Choose","Clear","Country","Data","Dataset","Dessert","Done","Download","Drink","Filters","GitHub","ID","IDs","In","Ingredient","Ingredients","Language","Main","Matched","Matches","Meal","Missing","No","None","Not","Open","Pantry","Ranking","Recipe","Recipes","Remove","Required","Salad","Sauce","Search","See","Selected","Show","Side","Snack","Soup","Stored","Switch","System","Time","Token","Try","Version","View","Your","a","account","all","allergy","an","and","app","below","by","check","color","countries","default","device","do","empty","filters","for","found","from","have","hours","how","ingredient","ingredients","internet","is","items","language","license","manually","many","matched","matching","min","missing","mode","more","names","newer","no","not","nutrition","on","only","or","pantry","ranked","recipe","recipes","release","required","results","retain","sample","sections","source","the","their","theme","this","to","type","update","updates","with","you","your","·","details","Method","Servings","cooking","instructions","available","Directions","are","shown","in","specified"]
    private static let tokenIndex=Dictionary(uniqueKeysWithValues:tokenWords.enumerated().map{($0.element,$0.offset)})
    private static func tokens(_ text:String,_ expression:String)->[String] {
        guard let re=try? NSRegularExpression(pattern:expression) else{return [text]}
        return re.matches(in:text,range:NSRange(text.startIndex...,in:text)).compactMap { Range($0.range,in:text).map { String(text[$0]) } }
    }
    private static func json(_ text:String)->String {
        guard let bytes=try? JSONSerialization.data(withJSONObject:text,options:[.fragmentsAllowed,.withoutEscapingSlashes]),
              let result=String(data:bytes,encoding:.utf8) else{return "\"\""}
        return result
    }
    static func apply(_ transform:String,_ text:String)->String? {
        switch transform {
        case "upside","upside-down","upsideDown": return tokens(text,#"\d+(?:\.\d+)?|[\s\S]"#).reversed().map{map($0,inverted)}.joined()
        case "sga","galactic": return map(text,galactic)
        case "morse":return tokens(text,#"\s+|[\s\S]"#).map{$0.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty ? "/":morse[$0.lowercased()] ?? $0}.joined(separator:" ")
        case "binary":return text.utf8.map{let s=String($0,radix:2);return String(repeating:"0",count:8-s.count)+s}.joined(separator:" ")
        case "hex":return text.utf8.map{String(format:"%02X",$0)}.joined(separator:" ")
        case "base64":return Data(text.utf8).base64EncodedString()
        case "leet":return map(text,leet)
        case "martian":return map(text,martian,fold:false)
        case "token":return "["+tokens(text,#"[A-Za-z]+(?:['’][A-Za-z]+)*|\d+(?:\.\d+)?|\s+|[^\s]"#).map{String(tokenIndex[$0] ?? 1)}.joined(separator:", ")+"]"
        case "emoji":return "🍽️ "+text
        case "ipa-uk","ipa-us":
            let lexicon=transform=="ipa-us" ? ipa_us:ipa_uk
            return tokens(text,#"[A-Za-z]+|[\s\S]"#).map{lexicon[$0.lowercased()] ?? $0}.joined()

        case "braille":return text.unicodeScalars.map { scalar in
            let s=String(scalar)
            if let v=braille[s.lowercased()]{return (s==s.uppercased() ? "⠠":"")+v}
            return punct[s] ?? s
        }.joined()
        case "hiero","hieroglyphs":return map(text,hiero)
        case "cuneiform":return map(text,cuneiform)
        case "zalgo":
            var pos=0
            let marks=["\u{0334}","\u{0335}","\u{0336}","\u{0337}","\u{0338}"]
            return text.unicodeScalars.map {scalar in
                let s=String(scalar)
                guard scalar.value>=65 && scalar.value<=90 || scalar.value>=97 && scalar.value<=122 else{return s}
                defer{pos+=1};return s+marks[pos%marks.count]
            }.joined()
        case "silent":return text
        case "python":return "print("+json(text)+")"
        case "c":return "puts("+json(text)+");"
        case "sql":return "SELECT '"+text.replacingOccurrences(of:"'",with:"''")+"' AS message;"
        case "ai","json":return json(text)
        default:return nil
        }
    }
}

import Foundation

@main struct ChristmasTurkeyCheck {
    static func main() {
        var calendar=Calendar(identifier:.gregorian)
        calendar.timeZone = .current
        func date(_ year:Int,_ month:Int,_ day:Int,_ hour:Int=0,_ minute:Int=0,_ second:Int=0)->Date {
            calendar.date(from:DateComponents(year:year,month:month,day:day,hour:hour,minute:minute,second:second))!
        }
        precondition(ChristmasTurkey.season(date(2025,12,24)) == nil)
        for year in [2026,2027,2028,2030,2100] {
            precondition(ChristmasTurkey.season(date(year,12,23,23,59,59)) == nil)
            precondition(ChristmasTurkey.season(date(year,12,24)) == year)
            precondition(ChristmasTurkey.season(date(year,12,25,23,59,59)) == year)
            precondition(ChristmasTurkey.season(date(year,12,26)) == nil)
            precondition(ChristmasTurkey.season(date(year,12,30)) == nil)
            precondition(ChristmasTurkey.season(date(year,1,1)) == nil)
        }
        print("PASS native annual Christmas date boundaries")
    }
}

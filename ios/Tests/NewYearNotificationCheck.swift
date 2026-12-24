import Foundation
import UserNotifications
@main struct NewYearNotificationCheck {
    static func main() {
        let date=NewYearSchedule.components()
        precondition(date.month == 1 && date.day == 1 && date.hour == 0 && date.minute == 0 && date.second == 0)
        let trigger=UNCalendarNotificationTrigger(dateMatching:date,repeats:true)
        precondition(trigger.repeats)
        guard let next=trigger.nextTriggerDate() else { fatalError("No next calendar notification date") }
        var calendar=Calendar(identifier:.gregorian)
        calendar.timeZone = .current
        let c=calendar.dateComponents([.month,.day,.hour,.minute],from:next)
        precondition(c.month==1 && c.day==1 && c.hour==0 && c.minute==0)
        print("PASS annual native iOS local notification trigger: \(next)")
    }
}

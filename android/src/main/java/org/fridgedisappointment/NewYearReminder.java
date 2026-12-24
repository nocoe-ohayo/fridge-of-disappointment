package org.fridgedisappointment;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Calendar;
import java.util.Locale;
import java.util.GregorianCalendar;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

/** User-opt-in, device-local annual notification. No network or identifiers. */
public final class NewYearReminder extends BroadcastReceiver {
    private static final String PREFS = "fridge-newyear";
    private static final String CHANNEL = "fridge-newyear";
    private static final String ACTION = "org.fridgedisappointment.NEW_YEAR";
    private static final int NOTIFICATION_ID = 20270101;
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }
    public static boolean enabled(Context c) { return prefs(c).getBoolean("enabled", false); }
    public static boolean permitted(Context c) {
        NotificationManager m=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
        if(Build.VERSION.SDK_INT>=24&&!m.areNotificationsEnabled())return false;
        if(Build.VERSION.SDK_INT>=26){NotificationChannel channel=m.getNotificationChannel(CHANNEL);if(channel!=null&&channel.getImportance()==NotificationManager.IMPORTANCE_NONE)return false;}
        return true;
    }
    static boolean exact(Context c) {
        AlarmManager a=(AlarmManager)c.getSystemService(Context.ALARM_SERVICE);
        return Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms();
    }
    static void setEnabled(Context c, boolean enable, String locale) {
        prefs(c).edit().putBoolean("enabled",enable).putString("locale",normalize(locale)).apply();
        reschedule(c);
    }
    private static String normalize(String locale) {
        if(locale==null || locale.length()>60) return "en";
        String l=locale.toLowerCase(Locale.ROOT);
        if(l.startsWith("yue"))return "yue";
        if(l.startsWith("zh-hant")||l.startsWith("zh-tw")||l.startsWith("zh-hk"))return "zh-Hant";
        if(l.startsWith("zh"))return "zh-Hans";
        String base=l.split("-",2)[0];
        return base.matches("[a-z]{2,3}")?base:"en";
    }
    static void updateLocale(Context c,String locale) { prefs(c).edit().putString("locale",normalize(locale)).apply(); }
    private static PendingIntent alarmIntent(Context c) {
        Intent i=new Intent(c,NewYearReminder.class).setAction(ACTION);
        return PendingIntent.getBroadcast(c,NOTIFICATION_ID,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static long nextMidnight(Calendar now) {
        Calendar date=new GregorianCalendar(now.getTimeZone(),Locale.ROOT);
        date.clear();date.set(now.get(Calendar.YEAR)+1,Calendar.JANUARY,1,0,0,0);
        return date.getTimeInMillis();
    }
    static void reschedule(Context c) {
        AlarmManager a=(AlarmManager)c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent p=alarmIntent(c);
        a.cancel(p);
        if(!enabled(c)||!permitted(c))return;
        long time=nextMidnight(new GregorianCalendar(TimeZone.getDefault(),Locale.ROOT));
        try {
            if(exact(c))a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,p);
            else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,p);
        } catch (SecurityException e) { a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,p); }
    }
    private static String[] copy(Context c) {
        String[] fallback={"🎆 Happy New Year! 🎉","May your fridge be full, and your year filled with health, happiness and fulfilled wishes! ❤️"};
        try (InputStream in=c.getAssets().open("newyear-copy.json");ByteArrayOutputStream b=new ByteArrayOutputStream()) {
            byte[] buf=new byte[4096];int n;
            while((n=in.read(buf))!=-1){b.write(buf,0,n);if(b.size()>65536)return fallback;}
            JSONObject all=new JSONObject(new String(b.toByteArray(),StandardCharsets.UTF_8));
            JSONArray row=all.optJSONArray(prefs(c).getString("locale","en"));
            if(row==null)row=all.getJSONArray("en");
            return new String[]{row.getString(0),row.getString(1)};
        } catch(Exception e){return fallback;}
    }
    @Override public void onReceive(Context c,Intent i) {
        if(ACTION.equals(i.getAction())){
            Calendar now=new GregorianCalendar(TimeZone.getDefault(),Locale.ROOT);
            int year=now.get(Calendar.YEAR);
            if(enabled(c)&&permitted(c)&&now.get(Calendar.MONTH)==Calendar.JANUARY&&now.get(Calendar.DAY_OF_MONTH)==1&&prefs(c).getInt("lastYear",0)<year){
                NotificationManager m=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
                if(Build.VERSION.SDK_INT>=26){
                    m.createNotificationChannel(new NotificationChannel(CHANNEL,"New Year greetings",NotificationManager.IMPORTANCE_DEFAULT));
                }
                String[] text=copy(c);
                Intent open=new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
                PendingIntent tap=PendingIntent.getActivity(c,NOTIFICATION_ID,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
                Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(c,CHANNEL):new Notification.Builder(c);
                b.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(text[0]).setContentText(text[1])
                    .setStyle(new Notification.BigTextStyle().bigText(text[1])).setContentIntent(tap).setAutoCancel(true);
                m.notify(NOTIFICATION_ID,b.build());
                prefs(c).edit().putInt("lastYear",year).apply();
            }
        }
        reschedule(c);
    }
}

package il.heynav.app;

import android.app.Notification;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/**
 * Notifications from other apps while driving (only when the driver turns on HeyNav's
 * "notification access"): which app and from whom, passed to the open HeyNav screen so it can
 * show a clear strip ("💬 WhatsApp · Moshe"). Nothing is stored or sent anywhere.
 */
public class Notes extends NotificationListenerService {
    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        MainActivity a = MainActivity.current;
        if (a == null || sbn == null || getPackageName().equals(sbn.getPackageName()) || sbn.isOngoing()) return;
        Notification n = sbn.getNotification();
        if (n == null || (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
        Bundle x = n.extras;
        CharSequence title = x == null ? null : x.getCharSequence(Notification.EXTRA_TITLE);
        String app = sbn.getPackageName();
        try {
            PackageManager pm = getPackageManager();
            ApplicationInfo info = pm.getApplicationInfo(sbn.getPackageName(), 0);
            app = String.valueOf(pm.getApplicationLabel(info));
        } catch (Exception ignored) { }
        a.note(sbn.getPackageName(), app, title == null ? "" : title.toString());
    }
}

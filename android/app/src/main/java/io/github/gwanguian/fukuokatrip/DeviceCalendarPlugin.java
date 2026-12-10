package io.github.gwanguian.fukuokatrip;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.provider.CalendarContract;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** 내용이 채워진 일정 작성 화면을 삼성 캘린더로 연다 (캘린더 권한 필요 없음) */
@CapacitorPlugin(name = "DeviceCalendar")
public class DeviceCalendarPlugin extends Plugin {

    private static final String SAMSUNG_CALENDAR = "com.samsung.android.calendar";

    @PluginMethod
    public void addEvent(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_INSERT)
            .setData(CalendarContract.Events.CONTENT_URI)
            .putExtra(CalendarContract.Events.TITLE, call.getString("title", ""))
            .putExtra(CalendarContract.Events.EVENT_LOCATION, call.getString("location", ""))
            .putExtra(CalendarContract.Events.DESCRIPTION, call.getString("description", ""))
            .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, call.getData().optLong("begin"))
            .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, call.getData().optLong("end"))
            .putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, call.getData().optBoolean("allDay"));
        try {
            try {
                getActivity().startActivity(new Intent(intent).setPackage(SAMSUNG_CALENDAR));
            } catch (ActivityNotFoundException e) {
                // 삼성 캘린더가 없는 폰은 기본 캘린더 앱으로
                getActivity().startActivity(intent);
            }
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("캘린더 앱을 찾지 못했어요");
        }
    }
}

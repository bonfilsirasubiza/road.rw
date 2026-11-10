package com.roadnet.dto.provider;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public class RecurringSlotRequest {

    @NotNull
    @Min(1)
    @Max(7)
    private Integer dayOfWeek;

    @NotNull
    @Min(0)
    @Max(23)
    private Integer startHour;

    @NotNull
    @Min(0)
    @Max(59)
    private Integer startMinute;

    @NotNull
    @Min(15)
    @Max(720)
    private Integer durationMinutes;

    @NotNull
    @Min(1)
    @Max(26)
    private Integer weeksAhead;

    private List<@Min(0) @Max(23) Integer> startHours;

    public Integer getDayOfWeek() {
        return dayOfWeek;
    }

    public void setDayOfWeek(Integer dayOfWeek) {
        this.dayOfWeek = dayOfWeek;
    }

    public Integer getStartHour() {
        return startHour;
    }

    public void setStartHour(Integer startHour) {
        this.startHour = startHour;
    }

    public Integer getStartMinute() {
        return startMinute;
    }

    public void setStartMinute(Integer startMinute) {
        this.startMinute = startMinute;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(Integer durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public Integer getWeeksAhead() {
        return weeksAhead;
    }

    public void setWeeksAhead(Integer weeksAhead) {
        this.weeksAhead = weeksAhead;
    }

    public List<Integer> getStartHours() {
        return startHours;
    }

    public void setStartHours(List<Integer> startHours) {
        this.startHours = startHours;
    }
}
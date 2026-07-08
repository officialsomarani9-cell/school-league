// demo.component.ts

import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

export interface DialogData {
  name: string;
}

interface Employee {
  id: number;
  name: string;
}

interface Appointment {
  name: string;
  from: Date;
  to: Date;
  employee: Employee;
}

@Component({
  selector: 'app-demo',
  templateUrl: './demo.component.html',
  styleUrls: ['./demo.component.css']
})
export class DemoComponent implements OnInit ,OnChanges{
  @Input() calenderEvents:any
  @Output() dateClick:EventEmitter<any>=new EventEmitter()
  private currentDate!: Date;
  private currentMonth!: number;
  private currentYear!: number;
  public currentMonthYear!: string;
  public days: any[] = [];
  public initialHours: string[] = [];
  public hours: string[] = [];
  public totalDaysWidth: number = 0;
  public selectedDay: number | null = null;
  public selectedMonth: number | null = null;

  public selectedItem: any;
  public selectedFrom: any;
  public selectedTo: any;

  events = [
    { date: new Date(2024, 6, 15), title: 'Meeting', description: 'Meeting' },
    { date: new Date(2024, 6, 20), title: 'Holiday', description: 'Holiday' },
    // Add more events as needed
  ];
  

  public settings = {
    programLuniVineri: { from: '09:00', to: '17:00' },
    programSambata: { from: '10:00', to: '16:00' },
    programDuminica: { from: '12:00', to: '15:00' },
  };

  public appointments: Appointment[] = [];
  public appointmentStrings: any[] = [];

  private workdaySettings = this.settings.programLuniVineri;
  private saturdaySettings = this.settings.programSambata;
  private sundaySettings = this.settings.programDuminica;

  constructor(private dialog: MatDialog) {}

  /** Parse a time string (e.g. "09:00", "17:00") and return the hour as a number */
  private extractHour(timeStr: string): number {
    if (!timeStr || typeof timeStr !== 'string') return 0;
    const parts = timeStr.split(':');
    const hour = parseInt(parts[0], 10);
    return Number.isNaN(hour) ? 0 : hour;
  }

  ngOnChanges(changes: SimpleChanges): void {
   this.updateDays();
  }

  ngOnInit() {
    this.initializeDate();
    this.updateDays();
    this.calculateTotalDaysWidth();
    this.updateCurrentMonthYear();
    this.generateHoursArray();
    this.generateInitialHoursArray();
    this.selectCurrentDay();
  }

  private initializeDate() {
    this.currentDate = new Date();
    this.currentMonth = this.currentDate.getMonth();
    this.currentYear = this.currentDate.getFullYear();
  }

  // private updateDays() {
  //   const daysInMonth = new Date(this.currentYear, this.currentMonth + 1, 0).getDate();
  //   this.days = Array.from({ length: daysInMonth }, (_, i) => {
  //     const dayDate = new Date(this.currentYear, this.currentMonth, i + 1);
  //     return {
  //       number: i + 1,
  //       dayOfWeek: this.getDayOfWeek(dayDate),
  //     };
  //   });
  // }

  private updateDays() {
    const daysInMonth = new Date(this.currentYear, this.currentMonth + 1, 0).getDate();
    const events = this.calenderEvents || [];
    this.days = Array.from({ length: daysInMonth }, (_, i) => {
      const dayDate = new Date(this.currentYear, this.currentMonth, i + 1);
      const eventsOnDay = events.filter((event: any) => this.isSameDay(new Date(event.start), dayDate));
      const className = eventsOnDay.length > 0 ? eventsOnDay[0].className : '';

      
      return {
        number: i + 1,
        dayOfWeek: this.getDayOfWeek(dayDate),
        events: eventsOnDay,
        className: className
      };
    });
  }
  
  private isSameDay(date1: Date, date2: Date): boolean {
   
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
  }

  getDayOfWeekName(dayOfWeek: number): string {
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return daysOfWeek[dayOfWeek];
  }
  

  private getDayOfWeek(date: Date): string {
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  }

  private calculateTotalDaysWidth() {
    this.totalDaysWidth = this.days.length * 60;
  }

  private updateCurrentMonthYear() {
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June', 'July',
      'August', 'September', 'October', 'November', 'December'
    ];
    this.currentMonthYear = `${monthNames[this.currentMonth]} ${this.currentYear}`;
  }

  public prevMonth() {
    if (this.currentMonth > 0) {
      this.currentMonth--;
    } else {
      this.currentMonth = 11;
      this.currentYear--;
    }

    this.updateDays();
    this.calculateTotalDaysWidth();
    this.updateCurrentMonthYear();
  }

  public nextMonth() {
    if (this.currentMonth < 11) {
      this.currentMonth++;
    } else {
      this.currentMonth = 0;
      this.currentYear++;
    }

    this.updateDays();
    this.calculateTotalDaysWidth();
    this.updateCurrentMonthYear();
  }

  public selectDay(index: number): void {
    this.selectedDay = this.days[index]?.number;
    this.selectedMonth = this.currentMonth + 1;

    this.currentDate = new Date(this.currentYear, this.currentMonth, this.days[index]?.number);
    const settings = this.getDaySettings(this.currentDate.getDay());

    if (settings.from === 'Closed' || settings.to === 'Closed') {
      this.hours = [];
      return;
    }

    this.generateHoursArray(settings.from, settings.to);
  }

  public selectCurrentDay() {
    const index = this.currentDate.getDate() - 1;
    this.selectedDay = this.days[index]?.number;
    this.selectedMonth = this.currentMonth + 1;

    this.currentDate = new Date(this.currentYear, this.currentMonth, this.days[index]?.number);
    const settings = this.getDaySettings(this.currentDate.getDay());

    if (settings.from === 'Closed' || settings.to === 'Closed') {
      this.hours = [];
      return;
    }

    this.generateHoursArray(settings.from, settings.to);
  }

  private generateHoursArray(start?: string, end?: string, day?: number) {
    var currentDay = new Date().getDay();

    if (!day) {
      var settings = this.getDaySettings(currentDay);
    }

    if (day && day == 0) {
      var settings = this.getDaySettings(1);
    }

    if (day && day == 1) {
      var settings = this.getDaySettings(6);
    }

    if (day && day == 2) {
      var settings = this.getDaySettings(0);
    }

    const startHour = this.extractHour(start || settings!.from) || 6;
    const endHour = this.extractHour(end || settings!.to) || 23;

    this.generateHours(startHour, endHour, undefined, undefined, day);
  }

  private generateInitialHoursArray() {
    const startHour = 6;
    const endHour = 23;
    this.generateHours(startHour, endHour, this.initialHours, true);
  }

  private generateHours(
    startHour: number,
    endHour: number,
    targetArray?: string[],
    isInitialHours?: boolean,
    day?: number
  ) {
    if (!day) {
      const intervalMinutes = 60;
      const hoursArray = targetArray || this.hours;
      hoursArray.length = 0;

      for (let hour = startHour; hour < endHour; hour++) {
        for (let minute = 0; minute < 60; minute += intervalMinutes) {
          if (hour === endHour - 1 && minute > 30 && !isInitialHours) {
            break;
          } else {
            const formattedHour = this.formatTime(hour, minute);
            hoursArray.push(formattedHour);
          }
        }
      }
    }

    if (day) {
      const selectedDate = new Date(this.currentYear, this.currentMonth, this.selectedDay!);
      const selectedDayOfWeek = selectedDate.getDay();

      if ((selectedDayOfWeek === 6 && day == 1) || (selectedDayOfWeek === 0 && day == 2) || (selectedDayOfWeek !== 6 && selectedDayOfWeek !== 0 && day == 0)) {
        const intervalMinutes = 60;
        const hoursArray = targetArray || this.hours;
        hoursArray.length = 0;

        for (let hour = startHour; hour < endHour; hour++) {
          for (let minute = 0; minute < 60; minute += intervalMinutes) {
            if (hour === endHour - 1 && minute > 30 && !isInitialHours) {
              break;
            } else {
              const formattedHour = this.formatTime(hour, minute);
              hoursArray.push(formattedHour);
            }
          }
        }
      }
    }
  }

  private getDaySettings(day: number) {
    switch (day) {
      case 0:
        return this.sundaySettings;
      case 6:
        return this.saturdaySettings;
      default:
        return this.workdaySettings;
    }
  }

  private formatTime(hour: number, minute: number): string {
    const formattedHour = hour < 10 ? `0${hour}` : `${hour}`;
    const formattedMinute = minute === 0 ? '00' : `${minute}`;
    return `${formattedHour}:${formattedMinute}`;
  }

  public showDialog(hour: string, employeeId: number | undefined) {
    const fromDate = this.getDateTime(new Date(this.currentDate), hour);
    const appointment = this.appointments.find(
      (x: any) =>
        x.employee.id == employeeId &&
        x.from.toISOString() == fromDate.toISOString()
    );
  }

  private getDateTime(date: Date, hourStr: string) {
    const [hour, minute] = hourStr.split(':').map(Number);
    date.setUTCHours(hour, minute, 0, 0);
    return date;
  }

  public isDaySelected(index: number): boolean {
    return (
      this.selectedDay === this.days[index]?.number &&
      this.selectedMonth === this.currentMonth + 1
    );
  }

  public isCurrentDay(index: number): boolean {
    const currentDate = new Date();
    const currentDay = currentDate.getDate();
    const currentMonth = currentDate.getMonth() + 1;
    return (
      this.days[index]?.number === currentDay &&
      this.currentMonth + 1 === currentMonth &&
      this.currentYear === currentDate.getFullYear()
    );
  }
}

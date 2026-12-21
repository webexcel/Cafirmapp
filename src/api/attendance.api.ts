import api from './client';
import { EP } from './endpoints';

export const attendanceApi = {
  getAttendance: (data: any) =>
    api.post(`${EP.ATTENDANCE}/getAttendance`, data),

  login: (data: any) =>
    api.post(`${EP.ATTENDANCE}/loginAttendance`, data),

  logout: (data: any) =>
    api.post(`${EP.ATTENDANCE}/logoutAttendance`, data),

  getByDate: (data: any) =>
    api.post(`${EP.ATTENDANCE}/getAttendanceByDate`, data),

  checkToday: (data: { emp_id: number }) =>
    api.post(`${EP.ATTENDANCE}/checkTodayAttendance`, data),

  // Leave: day-by-day status for one employee
  getDailyStatus: (data: { emp_id: number; start_date: string; end_date: string }) =>
    api.post(`${EP.ATTENDANCE}/getDailyStatus`, data),

  // Admins: everyone's status for one day (Mark Leave screen)
  getDayStatus: (data: { date: string }) =>
    api.post(`${EP.ATTENDANCE}/getDayStatus`, data),

  markLeave: (data: { emp_id: number; date: string; leave_type?: string; reason?: string }) =>
    api.post(`${EP.ATTENDANCE}/markLeave`, data),

  unmarkLeave: (data: { emp_id: number; date: string }) =>
    api.post(`${EP.ATTENDANCE}/unmarkLeave`, data),
};

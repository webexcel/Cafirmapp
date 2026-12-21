import api from './client';
import { EP } from './endpoints';

export const taskApi = {
  add: (data: any) =>
    api.post(`${EP.TASK}/addTask`, data),

  getByType: (data: any) =>
    api.post(`${EP.TASK}/getTasksByType`, data),

  updateStatus: (data: any) =>
    api.post(`${EP.TASK}/taskStatusUpdate`, data),

  // Start / pause / resume work on a task (records the times, notifies admins)
  timer: (data: { task_id: number; action: 'start' | 'pause' | 'resume' }) =>
    api.post(`${EP.TASK}/timer`, data),

  delete: (data: { task_id: number }) =>
    api.post(`${EP.TASK}/deleteTask`, { id: data.task_id }),

  getByPriority: () =>
    api.get(`${EP.TASK}/getTasksByPriority`),

  getViewTasks: (data: any) =>
    api.post(`${EP.TASK}/getViewTasks`, data),

  edit: (data: any) =>
    api.post(`${EP.TASK}/editTask`, data),

  getServicesForTask: (data: any) =>
    api.post(`${EP.TASK}/getServicesForTask`, data),

  getLatest: () =>
    api.get(`${EP.TASK}/getLatestTasks`),

  getByClient: (data: { client_id: number }) =>
    api.post(`${EP.TASK}/getTasksByClient`, data),

  getPartners: () =>
    api.get(`${EP.TASK}/getPartners`),
};

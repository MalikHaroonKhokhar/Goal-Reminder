import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("api", {
  setReminder: (minutes: number, seconds: number, text: string, repeat: boolean) =>
    ipcRenderer.send("set-reminder", { minutes, seconds, text, repeat }),
  cancelInput: () => ipcRenderer.send("cancel-input"),
  overlayDone: () => ipcRenderer.send("overlay-done"),
  onTaskText: (callback: (text: string) => void) =>
    ipcRenderer.on("task-text", (_event, text: string) => callback(text)),
  getReminders: (): Promise<Array<{ id: number; text: string; fireAt: number }>> =>
    ipcRenderer.invoke("get-reminders"),
  cancelReminder: (id: number) => ipcRenderer.send("cancel-reminder", id),
  onRemindersChanged: (
    callback: (list: Array<{ id: number; text: string; fireAt: number }>) => void,
  ) => ipcRenderer.on("reminders-changed", (_event, list) => callback(list)),
  openInput: () => ipcRenderer.send("open-input"),
  openTracker: () => ipcRenderer.send("open-tracker"),
});

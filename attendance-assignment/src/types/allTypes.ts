export interface SocketUser {
  userId: string;
  role: "student" | "teacher";
}
export interface scoketMess{
  event:"ATTENDANCE_MARKED"|"TODAY_SUMMARY"|"MY_ATTENDANCE"|"DONE",
  data:Record<string,'PRESENT'|'ABSENT'>
}
declare module "ws" {
  interface WebSocket {
    user?: SocketUser;
  }
}

export interface ActiveSession{
  classId: string,
  startedAt: string
  attendance: Record<string, string>;
  }

export {}
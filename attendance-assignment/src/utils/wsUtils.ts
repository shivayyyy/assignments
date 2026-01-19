
import { WebSocket, WebSocketServer } from "ws";
interface sentToAllProps{
    wss:WebSocketServer
    clientSocket:WebSocket
    payload:unknown
}
interface RoleProps{
    wss:WebSocketServer
    payload:object
    role:'student'|'teacher'
}


export function sentToAllExceptMe(props:sentToAllProps) {
    const {wss,clientSocket,payload}=props
    const sender=clientSocket;
  for (const ws of wss.clients) {
    if (
      
      ws.readyState === WebSocket.OPEN 
    ) {
      ws.send(JSON.stringify(payload));
    }
  }
}

export function sentToRole(props:RoleProps){
    const {payload,role,wss}=props
    for (const ws of wss.clients){
        if(ws.readyState === WebSocket.OPEN && ws.user?.role===role){
            ws.send(JSON.stringify(payload));
        }
    }
}

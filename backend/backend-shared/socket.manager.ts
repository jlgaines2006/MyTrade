import express from "express";

import {LogManager} from "./log.manager";

export type RoomJoinedHandler = (socket: any, room: string) => void;

export class SocketManager {

    public _logManager!:LogManager;
    public app!:express.Application;
    private readonly _io:any;
    private static _instance:SocketManager

    get io():any {
        return this._io;
    }


    constructor(http:any,server:any) {
        const origins ="*.*";
        this._io = require("socket.io")(http);
        this._io.origins(origins)
        this._io.set('origins',origins);
    }


    public static getInstance(http:any,server:any,logManager:LogManager):SocketManager {
        if (!SocketManager._instance) {
            SocketManager._instance=new SocketManager(http,server);
        }

        return SocketManager._instance;
    }

    public listen(onRoomJoined?: RoomJoinedHandler) {
        const logLevel = process.env.LOG_LEVEL ?? "info";
        const includeConsole =
            process.env.LOG_INCLUDE_CONSOLE?.trim().toLowerCase() === "true";
        this._logManager=LogManager.getInstance(logLevel,includeConsole);
        this._logManager.info("Starting SocketIO Listener","SocketListener.listen");

        this._io.on("connection", (socket:any)=> {
            this.listenConnection(socket);
            this.listenJoinRoom(socket, onRoomJoined);
            this.listenLeaveRoom(socket);
        });
    }

    public listenConnection(socket:any) {
        let address = socket.handshake.address;
        this._logManager.info('New connection from ' + address ,"SocketListener.connection");
        socket.join("connectedUsers");
    }

    public disconnectUser(token:string) {
        // send emit to connectedUsers room
        let command= {
            Command: {
                Action: "FORCE_DISCONNECT",
                Parameter: {Token: token}
            }
        };
        this._io.to("connectedUsers").emit(JSON.stringify(command));
    }

    public listenJoinRoom(socket:any, onRoomJoined?: RoomJoinedHandler) {

        socket.on('join',(room:string)=>{
            socket.join(room);
            if (onRoomJoined) {
                onRoomJoined(socket, room);
            }
        })
    }

    public listenLeaveRoom(socket:any) {
        socket.on('leave',(room:string)=>{
            socket.leave(room);
        })
    }

    private privatePublish<T>(room: string, event: string, payload: T): void {
        this._io.to(room).emit(event, payload);
    }

    public publish<T>(room: string, event: string, payload: T): void {
        if (!SocketManager._instance) {
            this._logManager.error("SocketManager has not been initialized.","SocketManager");

            throw new Error(
                "SocketManager has not been initialized."
            );

        }
        this.privatePublish(room, event, payload);
    }

}
import express from "express";

import {LogManager} from "./log.manager";

export type RoomJoinedHandler = (socket: any, room: string) => void;
export type RoomAuthorizationHandler = (
    room: string,
    token: string,
    refreshExpiry: boolean
) => string | undefined;

export class SocketManager {

    public _logManager!:LogManager;
    public app!:express.Application;
    private readonly _io:any;
    private static _instance:SocketManager
    private _roomAuthorizationHandler?: RoomAuthorizationHandler;

    get io():any {
        return this._io;
    }


    constructor(http:any,server:any) {
        const corsCheck = process.env.ENABLECORSCHECK === "true";

        const corsWhiteList = [
            "http://localhost:" + process.env.HTTPLISTENER_PORT
        ];

        const configuredOrigins =
            process.env.HTTPLISTENER_CORS_WHITELIST ?? "*";

        const origins = corsWhiteList.concat(configuredOrigins.split(","));

        this._io = require("socket.io")(http, {
            cors: {
                origin: corsCheck ? origins : true,
                credentials: true
            }
        });
    }


    public static getInstance(http:any,server:any,logManager:LogManager):SocketManager {
        if (!SocketManager._instance) {
            SocketManager._instance=new SocketManager(http,server);
        }

        return SocketManager._instance;
    }

    public listen(
        onRoomJoined?: RoomJoinedHandler,
        roomAuthorizationHandler?: RoomAuthorizationHandler
    ) {
        this._roomAuthorizationHandler = roomAuthorizationHandler;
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
        if (!this._roomAuthorizationHandler) {
            socket.join("connectedUsers");
        }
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

        socket.on('join',(room:string, token?:string)=>{
            if (typeof room !== "string" || !room.trim()) {
                socket.emit("error", { message: "Room is required" });
                return;
            }

            let joinRoom = room;

            if (this._roomAuthorizationHandler) {
                if (typeof token !== "string" || !token) {
                    socket.emit("error", { message: "Authorization required" });
                    return;
                }

                const authorizedRoom = this._roomAuthorizationHandler(room, token, true);
                if (!authorizedRoom) {
                    socket.emit("error", { message: "Room authorization failed" });
                    return;
                }

                this.leaveAuthorizedRoom(socket);
                socket.data.requestedRoom = room;
                socket.data.authorizedRoom = authorizedRoom;
                socket.data.roomToken = token;
                joinRoom = authorizedRoom;
            }

            socket.join(joinRoom);
            if (onRoomJoined) {
                onRoomJoined(socket, room);
            }
        })
    }

    public listenLeaveRoom(socket:any) {
        socket.on('leave',(room:string)=>{
            if (this._roomAuthorizationHandler) {
                if (socket.data.requestedRoom === room) {
                    this.leaveAuthorizedRoom(socket);
                }
                return;
            }

            socket.leave(room);
        })
    }

    /// <summary>
    /// Leaves the socket's authenticated room and clears its authorization state.
    /// </summary>
    private leaveAuthorizedRoom(socket:any): void {
        if (socket.data.authorizedRoom) {
            socket.leave(socket.data.authorizedRoom);
        }

        delete socket.data.requestedRoom;
        delete socket.data.authorizedRoom;
        delete socket.data.roomToken;
    }

    private privatePublish<T>(room: string, event: string, payload: T): void {
        if (!this._roomAuthorizationHandler) {
            this._io.to(room).emit(event, payload);
            return;
        }

        const members = this._io.sockets.adapter.rooms.get(room);
        if (!members) {
            return;
        }

        for (const socketId of members) {
            const socket = this._io.sockets.sockets.get(socketId);
            if (!socket) {
                continue;
            }

            const requestedRoom = socket.data.requestedRoom;
            const roomToken = socket.data.roomToken;

            if (socket.data.authorizedRoom !== room) {
                socket.leave(room);
                continue;
            }

            if (this._roomAuthorizationHandler(requestedRoom, roomToken, false) !== room) {
                this.leaveAuthorizedRoom(socket);
                continue;
            }

            socket.emit(event, payload);
        }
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

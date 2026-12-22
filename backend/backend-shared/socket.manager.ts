import express from "express";

import {LogManager} from "./log.manager";

export type RoomJoinedHandler = (socket: any, room: string) => void;
export type RoomAuthorizationHandler = (
    room: string,
    token: string,
    refreshExpiry: boolean
) => string | undefined | Promise<string | undefined>;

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

        socket.on('join',async (room:string, token?:string)=>{
            if (typeof room !== "string" || !room.trim()) {
                socket.emit("error", { message: "Room is required" });
                return;
            }

            let joinRoom = room;

            if (this._roomAuthorizationHandler) {
                const joinRevision = (socket.data.roomJoinRevision ?? 0) + 1;
                socket.data.roomJoinRevision = joinRevision;

                if (typeof token !== "string" || !token) {
                    socket.emit("error", { message: "Authorization required" });
                    return;
                }

                const authorizedRoom = await this.authorizeRoom(room, token, true);

                if (!socket.connected || socket.data.roomJoinRevision !== joinRevision) {
                    return;
                }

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
                socket.data.roomJoinRevision = (socket.data.roomJoinRevision ?? 0) + 1;

                if (socket.data.requestedRoom === room) {
                    this.leaveAuthorizedRoom(socket);
                }
                return;
            }

            socket.leave(room);
        })
    }

    /// <summary>
    /// Awaits the room authorization result and denies access if the validator fails.
    /// </summary>
    private async authorizeRoom(room: string, token: string, refreshExpiry: boolean): Promise<string | undefined> {
        let authorizedRoom: string | undefined;

        try {
            if (this._roomAuthorizationHandler) {
                authorizedRoom = await this._roomAuthorizationHandler(room, token, refreshExpiry);
            }
        } catch (err) {
            this._logManager.error("Room authorization unavailable", "SocketManager.authorizeRoom");
        }

        return authorizedRoom;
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

    private async privatePublish<T>(room: string, event: string, payload: T): Promise<void> {
        const members = this._io.sockets.adapter.rooms.get(room);
        if (!members) {
            return;
        }

        const publications: Promise<void>[] = [];
        for (const socketId of members) {
            const socket = this._io.sockets.sockets.get(socketId);
            if (socket) {
                publications.push(this.publishToAuthorizedSocket(socket, room, event, payload));
            }
        }

        await Promise.all(publications);
    }

    /// <summary>
    /// Validates a socket's token remotely without refreshing its expiry before delivering an event.
    /// Skips delivery when its membership changes during validation.
    /// </summary>
    private async publishToAuthorizedSocket<T>(socket:any, room: string, event: string, payload: T): Promise<void> {
        const requestedRoom = socket.data.requestedRoom;
        const roomToken = socket.data.roomToken;
        const joinRevision = socket.data.roomJoinRevision;

        if (socket.data.authorizedRoom !== room) {
            socket.leave(room);
            return;
        }

        if (typeof requestedRoom !== "string" || typeof roomToken !== "string") {
            this.leaveAuthorizedRoom(socket);
            return;
        }

        const authorizedRoom = await this.authorizeRoom(requestedRoom, roomToken, false);

        if (!socket.connected || socket.data.roomJoinRevision !== joinRevision ||
            socket.data.roomToken !== roomToken || socket.data.requestedRoom !== requestedRoom ||
            socket.data.authorizedRoom !== room) {
            return;
        }

        if (authorizedRoom !== room) {
            this.leaveAuthorizedRoom(socket);
            return;
        }

        socket.emit(event, payload);
    }

    public publish<T>(room: string, event: string, payload: T): Promise<void> | void {
        if (!SocketManager._instance) {
            this._logManager.error("SocketManager has not been initialized.","SocketManager");

            throw new Error(
                "SocketManager has not been initialized."
            );

        }
        if (!this._roomAuthorizationHandler) {
            this._io.to(room).emit(event, payload);
            return;
        }

        const result = this.privatePublish(room, event, payload);
        return result;
    }

}

import express from "express";

import {LogManager} from "../../backend-shared/LogManager";

export class SocketListener {

    private _logManager!:LogManager;
    public app!:express.Application;
    private readonly _io:any;
    private static _instance:SocketListener

    get io():any {
        return this._io;
    }


    constructor(http:any,server:any) {
        const origins ="*.*";
        this._io = require("socket.io")(http);
        this._io.origins(origins)
        this._io.set('origins',origins);
    }


    public static getInstance(http:any,server:any):SocketListener {
        if (!SocketListener._instance) {
            SocketListener._instance=new SocketListener(http,server);
        }

        return SocketListener._instance;
    }

    public listen() {
        this._logManager=LogManager.getInstance(configData.get('logManager.level'),configData.get('logManager.includeConsole'));
        this._logManager.info("Starting SocketIO Listener","SocketListener.listen");

        this._io.on("connection", socket=> {
            this.listenConnection(socket);
            this.listenJoinRoom(socket);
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

    public listenJoinRoom(socket:any) {

        socket.on('join',room=>{
            socket.join(room);
            // join the room and then send data ..
        })
    }

    public listenLeaveRoom(socket:any) {
        socket.on('leave',room=>{
            socket.leave(room);
            // join the room and then send data ..
        })
    }





}

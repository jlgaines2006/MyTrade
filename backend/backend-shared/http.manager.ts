import { Application } from "express";

import express from "express";

import cors from "cors";
import bodyParser from "body-parser";

import {LogManager} from "./log.manager";
import { errorHandler } from './handlers/error.handler';

export type ControllerLoader = (app: express.Application) => void;


export class HttpManager {
    _logManager: any;

    public app: express.Application;
    public _http: any;
    public _server: any;
    private static _instance: HttpManager;

    private constructor() {
        this.app = express();
        this._http = require("http").Server(this.app);
    }

    public static getInstance(): HttpManager {
        if (!HttpManager._instance) {
            HttpManager._instance = new HttpManager();
        }
        return HttpManager._instance;
    }

    get Http() {
        return this._http;
    }

    get Server() {
        return this._server;
    }

    public listen(appName:string="",loadControllers?: ControllerLoader) {
        const corsCheck = process.env.ENABLECORSCHECK==="true";
        const port = process.env.HTTPLISTENER_PORT;
        // this one is only for localhost socket.io
        const corsWhiteList = ["http://localhost:" + port];
        const corsWhiteListConfigList =  process.env.HTTPLISTENER_CORS_WHITELIST??"*";

        this._logManager = LogManager.getInstance(
            process.env.LOGMANAGER_LEVEL??"info",
            process.env.LOGMANAGER_INCLUDECONSOLE==="true"
        );

        this._logManager.info("Starting "+appName, "HttpListener.listen");
        let urlData = corsWhiteListConfigList.split(",");
        for (let i = 0; i < urlData.length; i++) {
            corsWhiteList.push(urlData[i]);
            this._logManager.info("Adding URL in CORS Whitelist : " + urlData[i], "HttpListener.listen");
        }
        this._logManager.info("CORS Url Whitelist is :" + JSON.stringify(corsWhiteList), "HttpListener.listen");

        this.app.use(bodyParser.urlencoded({ extended: false }));
        this.app.use(bodyParser.json());

        const corsOptions = {
            credentials: true,
            origin: (origin: any, callback: any) => {
                if (corsCheck === true) {
                    if (corsWhiteList.includes(origin) || origin === undefined) {
                        return callback(null, true);
                    }
                    this._logManager.error("Not allowed by CORS - MyTrade : " + origin, "HttpListener.listen");
                    callback(new Error("Not allowed by CORS - MyTrade"));
                } else {
                    return callback(null, true);
                }
            },
        };

        this.app.use(cors(corsOptions));

        if (loadControllers) {
            loadControllers(this.app);
        }

        // global error handler (registered after routes so Express catches route errors)
        this.app.use(errorHandler);

        // start server
        this._server = this._http.listen(port, () => {
            this._logManager.info("Server listening on port " + port, "HttpListener.listen");
        });
    }
}


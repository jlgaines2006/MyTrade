import moment from "moment";

const errorLog = require('./logging.library').errorlog;
const infoLog = require('./logging.library').infoLog;
const debugLog = require('./logging.library').infoLog;
const statsLog = require('./logging.library').statsLog;

export class LogManager {

    _level:string;
    _includeConsole:boolean
    private static _instance:LogManager

    private constructor(level:string,includeConsole:boolean=false) {
        this._level=level;
        this._includeConsole=includeConsole;

    }

    public static getInstance(level:string,includeConsole:boolean=false):LogManager {
        if (!LogManager._instance) {
            LogManager._instance=new LogManager(level,includeConsole);
        }
        return LogManager._instance;
    }

    public info(message:string,domain?:string):void {

        if (this._level==='info' || this._level==='debug') {
            if (domain) {
                infoLog.info(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ")+" [" + domain + "] "+ "[info] : "+message);
            } else {
                infoLog.info(message);
            }
        }
        if (this._includeConsole===true) {
            if (domain) {
                console.log(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ")+" [" + domain + "] "+ "[info] : "+message);
            } else {
                console.log(message);
            }
        }
    }

    public debug(message:string,domain?:string):void {
        if (this._level==='debug') {
            if (domain) {
                debugLog.debug(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ")+" [" + domain + "] "+ "[debug] : "+message);
            } else {
                debugLog.debug(message);
            }
        }
        if (this._includeConsole===true) {
            if (domain) {
                console.log(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ")+" [" + domain + "] "+ "[debug] : "+message);
            } else {
                console.log(message);
            }
        }
    }

    public error(message:string,domain?:string):void {
        if (domain) {
            errorLog.error(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ")+" [" + domain + "] "+ "[error] : "+message);
        } else {
            errorLog.error(message)
        }
        if (this._includeConsole===true) {
            if (domain) {
                console.log(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ")+" [" + domain + "] "+ "[error] : "+message);
            } else {
                console.log(message);
            }
        }
    }

    public stats(message:string,startTime?:Date,domain?:string):void {
        if (startTime && startTime!==undefined) {
            let millisecondTime=moment().diff(startTime, 'millisecond');
            if (domain) {
                statsLog.info(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ") + " [" + domain + "]:" + "[stats]: Elapsed=" + millisecondTime+" ms;StartTime="+startTime+";Message="+ message);
            } else {
                statsLog.info(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ") + " [stats]: Message="+ message);
            }
        } else {
            if (domain) {
                statsLog.info(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ") + " [" + domain + "]:" + "[stats]: Message="+ message);
            } else {
                statsLog.info(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ") + " [stats]: Message="+ message);
            }
        }


        if (this._includeConsole===true) {
            if (!startTime && startTime!==undefined) {
                let millisecondTime=moment().diff(startTime, 'millisecond');
                if (domain) {
                    console.log(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ") + " [" + domain + "] " + "[stats] : Elapsed in " + millisecondTime+" ms. StartTime :"+startTime+" -> "+ message);
                } else {
                    console.log(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ") + " [stats] :  ->  "+ message);
                }
            } else {
                if (domain) {
                    console.log(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ") + " [" + domain + "] " + "[stats] : -> "+ message);
                } else {
                    console.log(moment().format("YYYY-MM-DD HH:mm:ss:SSS ZZ") + " [stats] : -> "+ message);
                }
            }

        }
    }
}

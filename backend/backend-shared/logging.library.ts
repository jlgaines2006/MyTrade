import winston from "winston";

import winstonRotator from "winston-daily-rotate-file";

const logFormat=winston.format.combine(
    winston.format.timestamp({
        format: 'YYYY-MM-DD hh:mm:ss A ZZ'
    }),
    winston.format.align(),
    winston.format.printf(info=>`${info.level}: ${info.message}`,),
)

winston.loggers.add('infoLogger',{
    format:logFormat,
    transports:[
        new winstonRotator({
            filename:'./logs/mytrade-info-%DATE%.log',
            datePattern:'YYYY-MM-DD',
            level:'info',
        })
    ],
})

winston.loggers.add('errorLogger',{
    format:logFormat,
    transports:[
        new winstonRotator({
            filename:'./logs/mytrade-error-%DATE%.log',
            datePattern:'YYYY-MM-DD',
            level:'error',
        })
    ],
})

winston.loggers.add('debugLogger',{
    format:logFormat,
    transports:[
        new winstonRotator({
            filename:'./logs/mytrade-debug-%DATE%.log',
            datePattern:'YYYY-MM-DD',
            level:'debug',
        })
    ],
})

winston.loggers.add('statsLogger',{
    format:logFormat,
    transports:[
        new winstonRotator({
            filename:'./logs/mytrade-stats-%DATE%.log',
            datePattern:'YYYY-MM-DD',
            level:'info',
        })
    ],
})


const infoLogger=winston.loggers.get('infoLogger');
const errorLogger=winston.loggers.get('errorLogger');
const debugLogger=winston.loggers.get('debugLogger');
const statsLogger=winston.loggers.get('statsLogger');
module.exports = {
    'infoLog': infoLogger,
    'errorlog': errorLogger,
    'debugLog':debugLogger,
    'statsLog':statsLogger
};

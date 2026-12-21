import * as CryptoJS from 'crypto-js';

export class CryptoManager{
    _key: CryptoJS.lib.WordArray;
    _iv: CryptoJS.lib.WordArray;

    private static _instance:CryptoManager

    private constructor(key:string,iv:string) {
        this._key=CryptoJS.enc.Utf8.parse(key);
        this._iv=CryptoJS.enc.Utf8.parse(iv);
    }

    public static getInstance(key: string, iv: string): CryptoManager {
        if (!CryptoManager._instance) {
            CryptoManager._instance=new CryptoManager(key,iv);
        }
        return CryptoManager._instance;
    }


    public Encrypt(data:string) {
        let encryptedMessage = CryptoJS.AES.encrypt(CryptoJS.enc.Utf8.parse(data), this._key,
            {
                keySize: 128 / 8,
                iv: this._iv,
                mode: CryptoJS.mode.CBC,
                padding: CryptoJS.pad.Pkcs7
            });
        return encryptedMessage.toString();
    }

    public EncryptWithKey(data:string,key:string,iv:string) {
        let paramKey=CryptoJS.enc.Utf8.parse(key);
        let paramIv=CryptoJS.enc.Utf8.parse(iv);
        let encryptedMessage = CryptoJS.AES.encrypt(CryptoJS.enc.Utf8.parse(data), paramKey,
            {
                keySize: 128 / 8,
                iv: paramIv,
                mode: CryptoJS.mode.CBC,
                padding: CryptoJS.pad.Pkcs7
            });
        return encryptedMessage.toString();
    }

    public DecryptWithKey(data:string,key:string,iv:string) {
        let paramKey=CryptoJS.enc.Utf8.parse(key);
        let paramIv=CryptoJS.enc.Utf8.parse(iv);
        let decryptedMessage = CryptoJS.AES.decrypt(data, paramKey,
            {
                keySize: 128 / 8,
                iv: paramIv,
                mode: CryptoJS.mode.CBC,
                padding: CryptoJS.pad.Pkcs7
            });
        let dataReturn=CryptoJS.enc.Utf8.stringify(decryptedMessage);
        return dataReturn;
    }

    public Decrypt(data:string) {
        let decryptedMessage = CryptoJS.AES.decrypt(data, this._key,
            {
                keySize: 128 / 8,
                iv: this._iv,
                mode: CryptoJS.mode.CBC,
                padding: CryptoJS.pad.Pkcs7
            });
        let dataReturn=CryptoJS.enc.Utf8.stringify(decryptedMessage);
        return dataReturn;
    }


}

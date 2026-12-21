
export class UserProfile {
    public _id: string = "";
    public emailAddress: string = "";
    public firstName: string = "";
    public lastName: string = "";
}


export class User extends UserProfile {
    public password: string = "";
}

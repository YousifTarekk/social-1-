import {DeleteResult, HydratedDocument, Model, QueryFilter, QueryOptions} from "mongoose";

export abstract class BaseRepo<T> {
    // any ==> accept models with any query helpers / methods / virtuals (mongoose adds an "id" virtual)
    protected constructor(protected readonly model: Model<T, any, any, any>) {
    }
    async create(data:T){
        return this.model.create(data);
    }
    async update(filter:QueryFilter<T>,newData:Partial<T>,options?:QueryOptions<T>):Promise<HydratedDocument<T>|null>{
        return this.model.findOneAndUpdate(filter,newData,options);
    }
    async delete(filter:QueryFilter<T>):Promise<DeleteResult>{
        return this.model.deleteOne(filter);

    }
    async getOne(filter:QueryFilter<T>):Promise<HydratedDocument<T>|null>{
        return this.model.findOne(filter);
    }

}
import { Model, Document, FilterQuery, UpdateQuery, QueryOptions } from 'mongoose';

export class BaseRepository<T extends Document> {
  protected model: Model<T>;

  constructor(model: Model<T>) {
    this.model = model;
  }

  async create(data: Partial<T>): Promise<T> {
    return (await this.model.create(data as any)) as unknown as T;
  }

  async findById(id: string, select?: string, populate?: any): Promise<T | null> {
    let query: any = this.model.findById(id);
    if (select) query = query.select(select);
    if (populate) query = query.populate(populate);
    return (await query.exec()) as T | null;
  }

  async findOne(filter: FilterQuery<T>, select?: string, populate?: any): Promise<T | null> {
    let query: any = this.model.findOne(filter);
    if (select) query = query.select(select);
    if (populate) query = query.populate(populate);
    return (await query.exec()) as T | null;
  }

  async find(
    filter: FilterQuery<T> = {},
    select?: string,
    options: QueryOptions = {},
    populate?: any
  ): Promise<T[]> {
    let query: any = this.model.find(filter, select, options);
    if (populate) query = query.populate(populate);
    return (await query.exec()) as T[];
  }

  async findOneAndUpdate(
    filter: FilterQuery<T>,
    update: UpdateQuery<T>,
    options: QueryOptions = { new: true }
  ): Promise<T | null> {
    return (await this.model.findOneAndUpdate(filter, update, options).exec()) as T | null;
  }

  async updateMany(filter: FilterQuery<T>, update: UpdateQuery<T>): Promise<any> {
    return await this.model.updateMany(filter, update).exec();
  }

  async deleteOne(filter: FilterQuery<T>): Promise<any> {
    return await this.model.deleteOne(filter).exec();
  }

  async deleteMany(filter: FilterQuery<T>): Promise<any> {
    return await this.model.deleteMany(filter).exec();
  }
}

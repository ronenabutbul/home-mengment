import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Committee } from './Committee';
import { VoteResponse } from './VoteResponse';

@Entity<Vote>('votes')
export class Vote extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  committeeId = '';

  @Fields.string({ validate: Validators.required })
  title = '';

  @Fields.string({ allowNull: true })
  description?: string;

  @Fields.date({ validate: Validators.required })
  startDate = new Date();

  @Fields.date({ validate: Validators.required })
  endDate = new Date();

  @Fields.object({ validate: Validators.required })
  options: any = {};

  @Fields.object({ allowNull: true })
  results?: any;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Vote, Committee>(() => Committee, 'committeeId')
  committee?: Committee;

  @Relations.toMany<Vote, VoteResponse>(() => VoteResponse, 'voteId')
  responses?: VoteResponse[];
}












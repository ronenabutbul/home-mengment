import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Vote } from './Vote';
import { Owner } from './Owner';

@Entity<VoteResponse>('vote_responses')
export class VoteResponse extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  voteId = '';

  @Fields.uuid({ validate: Validators.required })
  ownerId = '';

  @Fields.object({ validate: Validators.required })
  response: any = {};

  @Fields.createdAt()
  createdAt = new Date();

  @Relations.toOne<VoteResponse, Vote>(() => Vote, 'voteId')
  vote?: Vote;

  @Relations.toOne<VoteResponse, Owner>(() => Owner, 'ownerId')
  owner?: Owner;
}












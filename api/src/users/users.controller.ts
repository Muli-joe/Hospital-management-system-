import { Controller } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly service: UsersService) {}
  // TODO: implement endpoints (see README / docs/architecture-notes.md)
}

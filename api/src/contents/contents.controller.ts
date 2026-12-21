import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { CurrentUser, type AuthUser } from '../common/current-user';
import { ListContentsDto, MarkPublishedDto, ReturnContentDto, SaveContentDto } from './content.dto';
import { ContentsService } from './contents.service';

@Controller('brands/:brandId/contents')
@UseGuards(JwtAuthGuard)
export class ContentsController {
  constructor(private contents: ContentsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Param('brandId') brandId: string, @Query() query: ListContentsDto) {
    return this.contents.list(user, brandId, query);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Param('brandId') brandId: string, @Body() dto: SaveContentDto) {
    return this.contents.create(user, brandId, dto);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('brandId') brandId: string, @Param('id') id: string) {
    return this.contents.get(user, brandId, id);
  }

  @Put(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('brandId') brandId: string,
    @Param('id') id: string,
    @Body() dto: SaveContentDto,
  ) {
    return this.contents.update(user, brandId, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('brandId') brandId: string, @Param('id') id: string) {
    return this.contents.remove(user, brandId, id);
  }

  @HttpCode(200)
  @Post(':id/submit')
  submit(@CurrentUser() user: AuthUser, @Param('brandId') brandId: string, @Param('id') id: string) {
    return this.contents.submit(user, brandId, id);
  }

  @HttpCode(200)
  @Post(':id/approve')
  approve(@CurrentUser() user: AuthUser, @Param('brandId') brandId: string, @Param('id') id: string) {
    return this.contents.approve(user, brandId, id);
  }

  @HttpCode(200)
  @Post(':id/return')
  giveBack(
    @CurrentUser() user: AuthUser,
    @Param('brandId') brandId: string,
    @Param('id') id: string,
    @Body() dto: ReturnContentDto,
  ) {
    return this.contents.giveBack(user, brandId, id, dto.note);
  }

  @Put(':id/targets/:targetId')
  markPublished(
    @CurrentUser() user: AuthUser,
    @Param('brandId') brandId: string,
    @Param('id') id: string,
    @Param('targetId') targetId: string,
    @Body() dto: MarkPublishedDto,
  ) {
    return this.contents.markPublished(user, brandId, id, targetId, dto.published);
  }
}

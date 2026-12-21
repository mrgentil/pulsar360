import { Body, Controller, Get, Header, HttpCode, Param, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ReviewDecisionDto } from './review.dto';
import { ReviewService } from './review.service';

@Throttle({ default: { limit: 30, ttl: 60_000 } })
@Controller('review')
export class ReviewController {
  constructor(private review: ReviewService) {}

  @Header('Cache-Control', 'no-store')
  @Get(':token')
  view(@Param('token') token: string) {
    return this.review.view(token);
  }

  @HttpCode(200)
  @Post(':token')
  decide(@Param('token') token: string, @Body() dto: ReviewDecisionDto) {
    return this.review.decide(token, dto);
  }
}

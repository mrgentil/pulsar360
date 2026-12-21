// brands/brands.controller.ts
import { Body, Controller, Get, Post, Req, UseGuards, Delete, Param, Put, Patch } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { BrandsService } from './brands.service';
import { CreateBrandDto, UpdateBrandDto } from './dto/create-brand.dto';
import { AddMemberDto, UpdateMemberRoleDto } from './dto/member.dto';
import { CreateChannelDto, UpdateChannelDto } from './dto/channel.dto';

@Controller('brands')
@UseGuards(JwtAuthGuard)
export class BrandsController {
    constructor(private service: BrandsService) {}

    // === GESTION DES MARQUES ===
    @Post()
    create(@Req() req: any, @Body() dto: CreateBrandDto) {
        return this.service.create(req.user.id, dto);
    }

    @Get('me')
    mine(@Req() req: any) {
        return this.service.mine(req.user.id);
    }

    @Get(':id')
    findOne(@Param('id') id: string, @Req() req: any) {
        return this.service.findOne(req.user.id, id);
    }

    @Put(':id')
    update(@Param('id') id: string, @Req() req: any, @Body() dto: UpdateBrandDto) {
        return this.service.update(req.user.id, id, dto);
    }

    @Delete(':id')
    delete(@Param('id') id: string, @Req() req: any) {
        return this.service.delete(req.user.id, id);
    }

    // === GESTION DES MEMBRES ===
    @Post(':id/members')
    addMember(@Param('id') brandId: string, @Req() req: any, @Body() dto: AddMemberDto) {
        return this.service.addMember(req.user.id, brandId, dto);
    }

    @Patch(':id/members/:memberId/role')
    updateMemberRole(
        @Param('id') brandId: string,
        @Param('memberId') memberId: string,
        @Req() req: any,
        @Body() dto: UpdateMemberRoleDto
    ) {
        return this.service.updateMemberRole(req.user.id, brandId, memberId, dto);
    }

    @Delete(':id/members/:memberId')
    removeMember(
        @Param('id') brandId: string,
        @Param('memberId') memberId: string,
        @Req() req: any
    ) {
        return this.service.removeMember(req.user.id, brandId, memberId);
    }

    // === GESTION DES CANAUX ===
    @Post(':id/channels')
    createChannel(@Param('id') brandId: string, @Req() req: any, @Body() dto: CreateChannelDto) {
        return this.service.createChannel(req.user.id, brandId, dto);
    }

    @Put(':id/channels/:channelId')
    updateChannel(
        @Param('id') brandId: string,
        @Param('channelId') channelId: string,
        @Req() req: any,
        @Body() dto: UpdateChannelDto
    ) {
        return this.service.updateChannel(req.user.id, brandId, channelId, dto);
    }

    @Delete(':id/channels/:channelId')
    deleteChannel(
        @Param('id') brandId: string,
        @Param('channelId') channelId: string,
        @Req() req: any
    ) {
        return this.service.deleteChannel(req.user.id, brandId, channelId);
    }
}

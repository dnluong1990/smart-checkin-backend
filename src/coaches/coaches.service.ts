import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCoachDto } from './dto/create-coach.dto';
import { UpdateCoachDto } from './dto/update-coach.dto';

@Injectable()
export class CoachesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateCoachDto) {
    return this.prisma.coach.create({ data });
  }

  async findAll(search?: string) {
    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }
    return this.prisma.coach.findMany({
      where,
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const coach = await this.prisma.coach.findUnique({
      where: { id },
    });
    if (!coach) {
      throw new NotFoundException('Huấn luyện viên không tồn tại.');
    }
    return coach;
  }

  async update(id: string, data: UpdateCoachDto) {
    await this.findOne(id);
    return this.prisma.coach.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    // Thay vì xóa cứng, chúng ta nên deactive status
    return this.prisma.coach.update({
      where: { id },
      data: { status: 'inactive' },
    });
  }
}

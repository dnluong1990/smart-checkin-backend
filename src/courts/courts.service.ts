import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCourtDto } from './dto/create-court.dto';
import { UpdateCourtDto } from './dto/update-court.dto';

@Injectable()
export class CourtsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateCourtDto) {
    return this.prisma.court.create({
      data: {
        name: data.name,
        type: data.type || 'indoor',
        status: data.status || 'available',
        sortOrder: data.sortOrder || 0,
      },
    });
  }

  async findAll() {
    return this.prisma.court.findMany({
      orderBy: { sortOrder: 'asc' },
    });
  }

  async findOne(id: string) {
    const court = await this.prisma.court.findUnique({
      where: { id },
    });
    if (!court) {
      throw new NotFoundException('Sân không tồn tại.');
    }
    return court;
  }

  async update(
    id: string,
    data: UpdateCourtDto,
  ) {
    await this.findOne(id);
    return this.prisma.court.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    // Thay đổi trạng thái thay vì xóa cứng
    return this.prisma.court.update({
      where: { id },
      data: { status: 'maintenance' },
    });
  }
}

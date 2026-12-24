import { Injectable } from '@nestjs/common';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import {
  type PageRequest,
  type PaginatedResult,
  paginated,
  resolvePageRequest,
} from '../../common/pagination/pagination';
import type { CourseRecord } from '../courses/course.types';

import type { LessonVersionRecord, PublicationRecord } from './publication.types';
import { PublicationsRepository } from './publications.repository';

@Injectable()
export class PublicationsService {
  constructor(private readonly publications: PublicationsRepository) {}

  async publish(courseId: string, publisherId: string): Promise<CourseRecord> {
    const course = await this.publications.findCourseForPublish(courseId);

    if (!course) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Khóa học không tồn tại');
    }

    if (course.status !== 'APPROVED') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Chỉ có thể xuất bản khóa học ở trạng thái APPROVED'
      );
    }

    const now = new Date();
    const version = course.publishedAt ? course.version + 1 : course.version;
    const lessons = course.modules.flatMap((courseModule) => courseModule.lessons);
    const published = await this.publications.publish(courseId, publisherId, version, lessons, now);

    if (!published) {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Không thể xuất bản khóa học ở trạng thái hiện tại'
      );
    }

    return published;
  }

  async listPublications(
    courseId: string,
    request: PageRequest
  ): Promise<PaginatedResult<PublicationRecord>> {
    if (!(await this.publications.courseExists(courseId))) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Khóa học không tồn tại');
    }

    const { page, pageSize } = resolvePageRequest(request);
    const { items, total } = await this.publications.listPublications(
      courseId,
      (page - 1) * pageSize,
      pageSize
    );

    return paginated(items, request, total);
  }

  async listLessonVersions(
    lessonId: string,
    request: PageRequest
  ): Promise<PaginatedResult<LessonVersionRecord>> {
    if (!(await this.publications.lessonExists(lessonId))) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Bài học không tồn tại');
    }

    const { page, pageSize } = resolvePageRequest(request);
    const { items, total } = await this.publications.listLessonVersions(
      lessonId,
      (page - 1) * pageSize,
      pageSize
    );

    return paginated(items, request, total);
  }
}

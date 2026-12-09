import type { Tone } from '../../shared/components/tone';
import type { HomeworkStatus, LessonType, Performance } from './model';

export const lessonTypeTones: Record<LessonType, Tone> = {
  regular: 'primary',
  makeup: 'accent',
  cancelled: 'neutral',
};

export const performanceTones: Record<Performance, Tone> = {
  '1': 'error',
  '2': 'warning',
  '3': 'neutral',
  '4': 'success',
  '5': 'success',
};

export const homeworkTones: Record<HomeworkStatus, Tone> = {
  done: 'success',
  partial: 'warning',
  'not-done': 'error',
  none: 'neutral',
};

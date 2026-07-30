import { TaskStatus } from '../types';

export const getValidTransitions = (current: TaskStatus): TaskStatus[] => {
  switch (current) {
    case 'todo':
      return ['in_progress'];
    case 'in_progress':
      return ['review'];
    case 'review':
      return ['done'];
    case 'done':
      return [];
    default:
      return [];
  }
};

export const isValidTransition = (current: TaskStatus, target: TaskStatus): boolean => {
  const allowed = getValidTransitions(current);
  return allowed.includes(target);
};

export const getTransitionErrorMessage = (current: TaskStatus, target: TaskStatus): string => {
  const currentLabel = current.replace('_', ' ');
  const targetLabel = target.replace('_', ' ');
  return `Invalid status transition from "${currentLabel}" to "${targetLabel}". Status must progress from: Todo -> In Progress -> Review -> Done.`;
};

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'member';
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: number;
  name: string;
  deadline: string;
  status: 'pending' | 'active' | 'completed';
  brief: string;
  created_at: string;
  updated_at: string;
}

export type TaskCategory = 'frontend' | 'backend' | 'design' | 'QA';
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';

export interface Task {
  id: number;
  project_id: number;
  project?: Project;
  title: string;
  description: string | null;
  assignee_id: number | null;
  assignee?: User | null;
  category: TaskCategory | null;
  estimated_effort: string | null;
  deadline: string | null;
  status: TaskStatus;
  time_logs?: {
    id: number;
    hours_logged: number;
    notes: string | null;
    logged_at: string;
  }[];
  created_at: string;
  updated_at: string;
}

export interface TimeLog {
  id: number;
  task_id: number;
  user_id: number;
  hours_logged: number;
  notes: string | null;
  logged_at: string;
  created_at: string;
  updated_at: string;
  user?: User;
}

export interface PaginatedResponse<T> {
  data: T[];
  links: {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    from: number;
    last_page: number;
    path: string;
    per_page: number;
    to: number;
    total: number;
  };
}

export interface Notification {
  id: number;
  user_id: number;
  title: string;
  content: string;
  is_read: boolean;
  created_at: string;
  updated_at: string;
}

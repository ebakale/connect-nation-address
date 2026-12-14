import { statusToneClass } from '@/lib/statusTone';
// Helpers that do not depend on component state.
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).


export const isUUID = (s: string) => /^[0-9a-fA-F-]{8}-[0-9a-fA-F-]{4}-[0-9a-fA-F-]{4}-[0-9a-fA-F-]{4}-[0-9a-fA-F-]{12}$/.test(s);

export const getPriorityColor = (priority: number) => {
  switch (priority) {
    case 1: return 'bg-red-100 text-red-800 border-red-200';
    case 2: return 'bg-orange-100 text-orange-800 border-orange-200';
    case 3: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 4: return 'bg-blue-100 text-blue-800 border-blue-200';
    case 5: return 'bg-gray-100 text-gray-800 border-gray-200';
    default: return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

export const getStatusColor = (status: string) => statusToneClass(status);

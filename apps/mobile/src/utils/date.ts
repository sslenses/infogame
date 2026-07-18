import { format, differenceInDays, parseISO, isValid } from 'date-fns';

export const formatReleaseDate = (dateString?: string): string => {
  if (!dateString) return 'TBA';
  const date = parseISO(dateString);
  if (!isValid(date)) return 'TBA';
  return format(date, 'MMM dd, yyyy');
};

export const getDaysUntilRelease = (dateString?: string): number => {
  if (!dateString) return 0;
  const date = parseISO(dateString);
  if (!isValid(date)) return 0;
  return differenceInDays(date, new Date());
};

import { useMutation, useQuery } from '@tanstack/react-query';
import { removeTicketOptions, saveTicketOptions, ticketHistoryOptions } from '../reportQueries';

/** Report numbers this device checked before. Without a connection the list is empty and the form still works. */
export default function useTicketHistory() {
  const { data: tickets = [] } = useQuery(ticketHistoryOptions());
  const save = useMutation(saveTicketOptions());
  const remove = useMutation(removeTicketOptions());

  return {
    tickets,
    saveTicket: save.mutate,
    removeTicket: remove.mutate,
    /** The number that is being removed. */
    removing: remove.isPending ? remove.variables : null,
    removeFailed: remove.isError,
  };
}

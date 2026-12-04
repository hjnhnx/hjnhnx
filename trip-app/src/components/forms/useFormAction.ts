"use client";

import { startTransition, useActionState, type FormEvent } from "react";

type State = { error?: string; ok?: boolean; message?: string };

/**
 * useActionState, but submitted via onSubmit so React does not reset the form
 * afterwards: on a validation error the user keeps everything they typed.
 */
export function useFormAction(action: (prev: State, form: FormData) => Promise<State>) {
  const [state, dispatch, pending] = useActionState(action, {});
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => dispatch(data));
  };
  return { state, pending, onSubmit };
}

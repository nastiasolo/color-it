import { usePerson } from './session';
import { SignedIn } from './SignedIn';
import { SignIn } from './SignIn';
import { UpdateNotice } from './UpdateNotice';

export function App() {
  const person = usePerson();
  return (
    <>
      {person ? <SignedIn key={person.id} person={person} /> : <SignIn />}
      <UpdateNotice />
    </>
  );
}

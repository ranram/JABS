import { DisplayText } from '../DisplayText';
import { useIdentityTextFit } from '../useIdentityTextFit';

export function ClassicWinnerName({ name }: { name: string }) {
  const ref = useIdentityTextFit(name, '.classic-name-text', 'width');
  return (
    <strong ref={ref} className="classic-name" data-entrance="result-name">
      <span className="classic-name-text">
        <DisplayText text={name} />
      </span>
    </strong>
  );
}

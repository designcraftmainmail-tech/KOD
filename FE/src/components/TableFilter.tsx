import Dropdown from "./Dropdown";

type Props<T extends string> = {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  buttonClassName?: string;
};

export default function TableFilter<T extends string>({ buttonClassName = "dash-chip", ...props }: Props<T>) {
  return (
    <>
      <div className="table-filter min-[36rem]:hidden">
        <Dropdown {...props} />
      </div>
      <div className="hidden min-[36rem]:contents">
        {props.options.map(option => (
          <button key={option.value} type="button" className={buttonClassName}
            aria-pressed={props.value === option.value} onClick={() => props.onChange(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
    </>
  );
}

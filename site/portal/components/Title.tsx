export function Title({
  plain,
  accent,
  as: Tag = "h2",
  className = "h2 h2--sm",
}: {
  plain: string;
  accent?: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <Tag className={className}>
      <span className="ln">
        <span>{plain}</span>
      </span>
      {accent && (
        <>
          {" "}
          <span className="ln">
            <span>
              <em className="serif gold-text">{accent}</em>
            </span>
          </span>
        </>
      )}
    </Tag>
  );
}

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { calculateBits, parseInteger, type BitOperation } from "./math";
import { CopyButton } from "./shared";
const operators: Record<BitOperation, string> = {
  and: "AND",
  or: "OR",
  xor: "XOR",
  not: "NOT",
  left: "Left shift",
  right: "Right shift",
};
export function BitwiseLab() {
  const [raw, setRaw] = useState("42"),
    [operand, setOperand] = useState("1"),
    [operation, setOperation] = useState<BitOperation>("left"),
    [width, setWidth] = useState(8),
    [signed, setSigned] = useState(false),
    [bit, setBit] = useState(0),
    [base, setBase] = useState(10);
  const reduced = useReducedMotion();
  let data: ReturnType<typeof calculateBits> | null = null,
    error = "";
  try {
    data = calculateBits(
      parseInteger(raw),
      operation === "not" ? 0n : parseInteger(operand),
      operation,
      width,
      signed,
    );
  } catch (e) {
    error = (e as Error).message;
  }
  const shifting = operation === "left" || operation === "right";
  const format = (value: bigint) =>
    base === 10
      ? value.toString()
      : `${base === 16 ? "0x" : base === 2 ? "0b" : "0o"}${BigInt.asUintN(width, value).toString(base)}`;
  function row(
    label: string,
    value: bigint,
    editable: boolean,
    target: "a" | "b" = "a",
  ) {
    return (
      <div className="dev-bit-row">
        <div className="dev-stage-label">
          <span>{label}</span>
          <code>
            {signed ? BigInt.asIntN(width, value).toString() : value.toString()}
          </code>
        </div>
        <div
          className="dev-bits"
          style={{
            gridTemplateColumns: `repeat(${Math.min(width, 16)}, minmax(0, 1fr))`,
          }}
        >
          {value
            .toString(2)
            .padStart(width, "0")
            .split("")
            .map((digit, index) => {
              const position = width - index - 1,
                discarded =
                  editable &&
                  target === "a" &&
                  shifting &&
                  (operation === "left"
                    ? position >= width - Number(operand)
                    : position < Number(operand)),
                fill =
                  shifting &&
                  (operation === "left"
                    ? position < Number(operand)
                    : position >= width - Number(operand));
              return (
                <div key={position}>
                  <small>{position}</small>
                  <motion.button
                    key={position}
                    initial={false}
                    animate={{
                      backgroundColor:
                        digit === "1"
                          ? "var(--dev-bit-on)"
                          : "var(--cs-elevated)",
                      scale: 1,
                    }}
                    whileTap={reduced ? undefined : { scale: 0.88 }}
                    transition={{ duration: reduced ? 0 : 0.22 }}
                    className={`${digit === "1" ? "on" : ""} ${discarded ? "dev-discarded-bit" : ""} ${!editable && fill ? "dev-filled-bit" : ""} ${position === bit ? "inspected" : ""}`}
                    aria-label={`${label} bit ${position}: ${digit}${editable ? ", toggle" : ", inspect"}`}
                    aria-pressed={position === bit}
                    onClick={() => {
                      setBit(position);
                      if (editable) {
                        const next = value ^ (1n << BigInt(position));
                        if (target === "a")
                          setRaw(
                            format(signed ? BigInt.asIntN(width, next) : next),
                          );
                        else
                          setOperand(
                            format(signed ? BigInt.asIntN(width, next) : next),
                          );
                      }
                    }}
                  >
                    <motion.span
                      key={digit}
                      style={{ display: "inline-block" }}
                      initial={
                        reduced
                          ? false
                          : {
                              opacity: 0.4,
                              x:
                                !editable && shifting
                                  ? operation === "left"
                                    ? 12
                                    : -12
                                  : 0,
                              rotateX: editable ? 65 : 0,
                            }
                      }
                      animate={{ opacity: 1, x: 0, rotateX: 0 }}
                      transition={{ duration: reduced ? 0 : 0.22 }}
                    >
                      {digit}
                    </motion.span>
                  </motion.button>
                  {!editable && fill && (
                    <small>{data?.signFill ? "sign" : "zero"}</small>
                  )}
                  {discarded && <small>out</small>}
                </div>
              );
            })}
        </div>
      </div>
    );
  }
  const aBit = Number(((data?.input ?? 0n) >> BigInt(bit)) & 1n),
    bBit = Number(((data?.operand ?? 0n) >> BigInt(bit)) & 1n);
  return (
    <div className="dev-tool">
      <div className="dev-tool-heading">
        <div>
          <span className="dev-eyebrow">03 / THINK IN BINARY</span>
          <h2>Every bit has a part to play.</h2>
          <p>Flip a cell. Trace the operation. See the result.</p>
        </div>
        <div className="dev-inline">
          <label>
            Width
            <select
              aria-label="Bit width"
              value={width}
              onChange={(e) => {
                setWidth(+e.target.value);
                setBit(0);
              }}
            >
              {[8, 16, 32].map((n) => (
                <option key={n} value={n}>
                  {n} bits
                </option>
              ))}
            </select>
          </label>
          <label>
            Interpretation
            <select
              aria-label="Bit interpretation"
              value={signed ? "signed" : "unsigned"}
              onChange={(e) => setSigned(e.target.value === "signed")}
            >
              <option value="unsigned">Unsigned</option>
              <option value="signed">Signed</option>
            </select>
          </label>
        </div>
      </div>
      <div className="dev-chips">
        {Object.entries(operators).map(([id, label]) => (
          <button
            aria-pressed={operation === id}
            key={id}
            onClick={() => setOperation(id as BitOperation)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="dev-split">
        <section className="dev-stage dev-bit-stage">
          <div className="dev-inputbar">
            <label>
              Input A
              <input
                aria-label="Input A"
                maxLength={80}
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
              />
            </label>
            {operation !== "not" && (
              <label>
                {shifting ? "Shift positions" : "Input B"}
                <input
                  aria-label={shifting ? "Shift positions" : "Input B"}
                  maxLength={80}
                  value={operand}
                  onChange={(e) => setOperand(e.target.value)}
                />
              </label>
            )}
            <label>
              Cell edit format
              <select
                aria-label="Cell edit format"
                value={base}
                onChange={(e) => {
                  setBase(+e.target.value);
                }}
              >
                <option value="10">Decimal</option>
                <option value="2">Binary</option>
                <option value="16">Hex</option>
                <option value="8">Octal</option>
              </select>
            </label>
          </div>
          {error ? (
            <p role="alert" className="dev-error">
              {error}
            </p>
          ) : (
            data && (
              <>
                {row("Input A", data.input, true)}
                {!shifting &&
                  operation !== "not" &&
                  row("Input B", data.operand, true, "b")}
                <div className="dev-bit-flow">
                  <span>
                    {shifting ? (operation === "left" ? "←" : "→") : "↓"}
                  </span>
                  <strong>{operators[operation]}</strong>
                  <span>
                    {shifting
                      ? `${operand} positions · discarded bits value ${data.discarded}`
                      : operation === "not"
                        ? "Invert every bit"
                        : `Apply ${operators[operation]} independently to each pair`}
                  </span>
                </div>
                {row("Result", data.result, false)}
                <div className="dev-conversions">
                  {[
                    ["Decimal", data.decimal.toString()],
                    ["Hexadecimal", data.hex],
                    ["Octal", data.octal],
                    ["Binary", data.binary],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <small>{label}</small>
                      <code>{value}</code>
                      <CopyButton text={value} />
                    </div>
                  ))}
                </div>
                {data.masked && (
                  <p className="dev-notice">
                    Input A is masked to {width} bits: interpreted as{" "}
                    {data.inputDecimal.toString()}. Only the low {width} bits
                    participate.
                  </p>
                )}
              </>
            )
          )}
        </section>
        <aside className="dev-inspector">
          <span className="dev-eyebrow">LOGIC LENS</span>
          <h3>
            {shifting
              ? "Shift mechanics"
              : `Bit ${bit} · ${operators[operation]}`}
          </h3>
          {shifting ? (
            <>
              <div className="dev-gate">
                {operation === "left" ? "←" : "→"} {operand}
              </div>
              <p>
                {operation === "left"
                  ? "High bits leave the register; low positions fill with zero."
                  : signed
                    ? "Right shifts replicate the sign bit. Negative numbers stay negative."
                    : "Right shifts fill high positions with zero."}
              </p>
              <p>
                Counts may range from 0 to {width}. At {width}, all original
                bits are discarded.
              </p>
            </>
          ) : (
            <>
              <div className="dev-gate">
                <span>
                  {aBit}
                  {operation !== "not" && ` · ${bBit}`}
                </span>
                <strong>{operators[operation]}</strong>
                <span>
                  →{" "}
                  {operation === "not"
                    ? 1 - aBit
                    : operation === "and"
                      ? aBit & bBit
                      : operation === "or"
                        ? aBit | bBit
                        : aBit ^ bBit}
                </span>
              </div>
              <table className="dev-truth">
                <caption>Truth table · choose a row to set bit {bit}</caption>
                <thead>
                  <tr>
                    <th>A</th>
                    {operation !== "not" && <th>B</th>}
                    <th>Output</th>
                    <th>Try</th>
                  </tr>
                </thead>
                <tbody>
                  {(operation === "not"
                    ? [
                        [0, 0],
                        [1, 0],
                      ]
                    : [
                        [0, 0],
                        [0, 1],
                        [1, 0],
                        [1, 1],
                      ]
                  ).map(([a, b]) => (
                    <tr
                      key={`${a}${b}`}
                      data-active={
                        a === aBit && (operation === "not" || b === bBit)
                      }
                    >
                      <td>{a}</td>
                      {operation !== "not" && <td>{b}</td>}
                      <td>
                        {operation === "not"
                          ? 1 - a
                          : operation === "and"
                            ? a & b
                            : operation === "or"
                              ? a | b
                              : a ^ b}
                      </td>
                      <td>
                        <button
                          aria-label={`Set truth row ${a} ${b}`}
                          disabled={!data}
                          onClick={() => {
                            if (!data) return;
                            const mask = 1n << BigInt(bit);
                            setRaw(
                              format(
                                (data.input & ~mask) |
                                  (BigInt(a) << BigInt(bit)),
                              ),
                            );
                            setOperand(
                              format(
                                (data.operand & ~mask) |
                                  (BigInt(b) << BigInt(bit)),
                              ),
                            );
                          }}
                        >
                          Set
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <h4>Bit tricks</h4>
          <p>
            Power of two (unsigned bit pattern):{" "}
            <strong>
              {data &&
              data.input > 0n &&
              (data.input & (data.input - 1n)) === 0n
                ? "Yes"
                : "No"}
            </strong>
          </p>
          <p>
            Parity:{" "}
            <strong>{data ? (data.input & 1n ? "Odd" : "Even") : "—"}</strong>
          </p>
          <button
            disabled={!data}
            onClick={() =>
              data && setRaw(format(data.input & (data.input - 1n)))
            }
          >
            Clear lowest set bit
          </button>
          <p className="dev-footnote">
            Result cells select a bit for inspection. Input cells toggle it.
            Highlighted result positions show fill bits.
          </p>
        </aside>
      </div>
      <div className="dev-inputbar">
        <button
          onClick={() => {
            setRaw("42");
            setOperand("1");
            setOperation("left");
            setWidth(8);
            setSigned(false);
            setBit(0);
            setBase(10);
          }}
        >
          Reset register
        </button>
      </div>
      <p className="dev-footnote">
        Educational fixed-width arithmetic using BigInt, masked modulo 2^{width}
        . Signed mode uses two’s complement. JavaScript Number operators instead
        use 32-bit integers and mask shift counts modulo 32; this lab
        deliberately accepts counts up to the full width.
      </p>
    </div>
  );
}

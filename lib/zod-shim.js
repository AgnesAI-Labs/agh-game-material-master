// Minimal runtime stand-in for the schema builder used by the wire manifest.
//
// The upstream host used these schemas for its remote-service (RPC) codec
// registry. AGH has no RPC surface, so the manifest is never registered and the
// schemas are only built as inert descriptors. This shim keeps that build step
// working without pulling a schema-validation dependency into the package.
const node = (kind) => {
    const inner = { kind, _def: { typeName: kind } };
    return new Proxy(inner, {
        get(target, prop) {
            if (prop in target)
                return target[prop];
            if (prop === "parse")
                return (value) => value;
            if (prop === "safeParse")
                return (value) => ({ success: true, data: value });
            return () => target.proxy;
        }
    });
};
const make = (kind) => {
    const factory = (...args) => {
        const built = node(kind);
        built.args = args;
        built.proxy = built;
        return built;
    };
    factory.kind = kind;
    return factory;
};
export const z = {
    string: make("string"),
    number: make("number"),
    boolean: make("boolean"),
    unknown: make("unknown"),
    any: make("any"),
    void: make("void"),
    null: make("null"),
    literal: make("literal"),
    enum: make("enum"),
    nativeEnum: make("nativeEnum"),
    date: make("date"),
    object: make("object"),
    array: make("array"),
    tuple: make("tuple"),
    record: make("record"),
    union: make("union"),
    discriminatedUnion: make("discriminatedUnion"),
    intersection: make("intersection"),
    lazy: make("lazy")
};
export default z;

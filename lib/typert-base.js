/**
 * Base class for the studio gateway.
 *
 * Upstream the gateway was a remote-service object registered with the host's
 * RPC registry. AGH exposes no such registry, so the base class only records the
 * name. Every capability used by the tool surface lives on the gateway itself,
 * which is why the whole method set keeps working without a transport.
 */
export class TypertRemoteService {
    constructor(ctx, name) {
        this.ctx = ctx;
        this.name = name;
    }
    /** Expose the surface description the upstream host used to publish. */
    describe() {
        return { service: this.name };
    }
    [Symbol.dispose]() {
        return undefined;
    }
}
export default TypertRemoteService;

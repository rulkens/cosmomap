/**
 * A place on the flight. `atSec` is the second in the recording where it is on
 * screen: the still is shot at that second's pose and the film rests there. `factId` names the
 * fact whose `short` is its caption; `line` is a caption written for
 * the stop, shown in its place, with `factId` kept beside it when the line
 * rests on that fact's source.
 */
export type FlightStop = {
  id: string;
  atSec: number;
  name: string;
  factId?: string;
  line?: string;
};

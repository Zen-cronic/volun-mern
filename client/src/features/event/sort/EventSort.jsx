import PropTypes from "prop-types";
import { useLazyPostSortedEventsQuery } from "../eventsApiSlice";
import { Button, Form } from "react-bootstrap";
import findingQueryTypes from "../../../config/findingQueryTypes";
import usePublicOrPrivateNavigate from "../../../hooks/usePublicOrPrivateNavigate";

const EventSort = ({
  setFindingQuery,
  sortOption,
  setSortOption,
  onFilter,
  filtering,
}) => {
  const [sortEvents, { isFetching }] = useLazyPostSortedEventsQuery();
  const navigateFn = usePublicOrPrivateNavigate();
  const canSort = Boolean(sortOption) && !isFetching && !filtering;

  const sortOptionsSelect = (
    <Form.Select
      value={sortOption}
      aria-label="Sort events by"
      name="sortSelect"
      onChange={(event) => setSortOption(event.target.value)}
    >
      <option value={""}>Sort events by</option>
      <option value={"soonest"}>Soonest (Excludes Past events)</option>
      <option value={"event_az"}>Alphabetically</option>
      <option value={"open"}>Open Positions (descending)</option>
    </Form.Select>
  );

  const handleSortSubmit = async () => {
    if (!canSort) {
      return;
    }

    if (onFilter) return onFilter();

    try {
      await sortEvents({ [sortOption]: sortOption !== "open" }).unwrap();

      navigateFn("/events/sort");

      setFindingQuery((prev) => ({
        ...prev,
        findingQueryType: findingQueryTypes.SORT,
        findingQueryVal: sortOption,
      }));
    } catch (error) {
      console.log("Sort error: ", error);
    }
  };
  const sortSubmitButton = (
    <Button onClick={handleSortSubmit} disabled={!canSort} type="button">
      Sort events
    </Button>
  );

  return (
    <>
      {sortOptionsSelect}
      {sortSubmitButton}
    </>
  );
};

EventSort.propTypes = {
  setFindingQuery: PropTypes.func.isRequired,
  sortOption: PropTypes.string.isRequired,
  setSortOption: PropTypes.func.isRequired,
  onFilter: PropTypes.func,
  filtering: PropTypes.bool.isRequired,
};

export default EventSort;

const asyncHandler = require("express-async-handler");
const requiredInputChecker = require("../helpers/requiredInputChecker");

const {
  sortEventsHelper,
  sortEventsByEventDate,
} = require("../helpers/sortEventsHelper");

const { FILTER_OPTIONS } = require("../config/filterOptions");
const { SORT_OBJECT } = require("../config/sortOptions");
const sortUpcomingEventsDates = require("../helpers/sortUpcomingEventsDates");
const {
  getAllEvents,
  createNewEvent,
  getEventById,
  searchEvents,
  updateEventInfo,
  deleteEvent,
  getSignedUpVolunteers,
  filterEvents,
} = require("../service/eventsService");
const { findDuplicateEvent } = require("../helpers/findDuplicateEvent");

const createNewEventHandler = asyncHandler(async (req, res) => {
  const { eventName, eventVenue, eventDates, eventDescription, shifts } =
    req.body;

  if (requiredInputChecker(req.body)) {
    return res.status(400).json({ message: "All fields required" });
  }

  const newEvent = await createNewEvent(req.body);

  if (!newEvent) {
    return res.status(409).json({ message: "Event already exists" });
  }
  res.json({ newEvent });
});

const getAllEventsHandler = asyncHandler(async (req, res) => {
  const events = await getAllEvents();

  if (!events?.length) {
    return res.status(400).json({ message: "No events exist" });
  }

  res.json({ events });
});

const getEventByIdHandler = asyncHandler(async (req, res) => {
  const { eventId } = req.params;

  if (requiredInputChecker(req.body)) {
    return res.status(400).json({ message: "All fields required" });
  }

  const existingEvent = await getEventById(eventId);

  if (!existingEvent) {
    return res.status(404).json({ message: "Event Does Not Exist" });
  }

  return res.json({ existingEvent });
});

//search events
const searchEventsHandler = asyncHandler(async (req, res) => {
  // /search/?q=:query
  const { q } = req.query;

  const allEvents = await getAllEvents();

  const matchingEvents = searchEvents(allEvents, q);

  return res.status(200).json({ searchTerm: q, matchingEvents });
});



const updateEventInfoHandler = asyncHandler(async (req, res) => {
  const {
    eventId,
    eventName,
    eventVenue,
    eventDates,
    eventDescription,
    shifts,
  } = req.body;

  if (requiredInputChecker(req.body)) {
    return res.status(400).json({ message: "All fields required" });
  }

  const existingEvent = await getEventById(eventId);

  if (!existingEvent) {
    return res.status(400).json({ message: "Event DNE for PUT event info" });
  }

  const duplicate = await findDuplicateEvent();

  if (duplicate && duplicate._id.toString() !== existingEvent._id.toString()) {
    return res.status(409).json({
      message: "The renamed eventName already exists",
      duplicateEvent: duplicate,
    });
  }

  const updatedEvent = await updateEventInfo(existingEvent, req.body);

  console.log("updatedEvent: ", updatedEvent);
  return res.status(200).json({ updatedEvent });
});

//ltr notify signed up
const deleteEventHandler = asyncHandler(async (req, res) => {
  const { eventId } = req.body;

  if (!eventId) {
    return res.status(400).json({ message: "eventId required for delete" });
  }

  const existingEvent = await getEventById(eventId);

  if (!existingEvent) {
    return res.status(400).json({ message: "Event DNE for DELETE event" });
  }

  const deletedEvent = await deleteEvent(eventId);

  const message = `Event: '${deletedEvent.eventName}' deleted`;

  return res.status(200).json({ message });
});

const getSignedUpVolunteersHandler = asyncHandler(async (req, res) => {
  const { eventId } = req.body;
  if (!eventId) {
    return res
      .status(400)
      .json({ message: "eventId required for viewing signed up volunteers" });
  }

  const existingEvent = await getEventById(eventId);

  if (!existingEvent) {
    return res
      .status(400)
      .json({ message: "event DNE to get the signedUP voluns" });
  }

  const { shiftVolunteers, totalUniqueVolunteers } =
    await getSignedUpVolunteers(existingEvent.shifts);

  res.json({ shiftVolunteers, totalUniqueVolunteers });
});

const sortEventsHandler = [
  asyncHandler(async (req, res, next) => {
    //only 1 sort option at a time
    const [[sortOption, orderBool]] = Object.entries(req.body);

    // console.log(sortOption, orderBool);
    if (sortOption === SORT_OBJECT.SOONEST.sortOption) {
      return next();
    }

    const sortedEvents = await sortEventsHelper(sortOption, orderBool).then(
      (events) =>
        events.map((event) => ({
          eventId: event._id,
          eventName: event.eventName,
        }))
    );

    return res.json({ sortedEvents });
  }),

  //sort by soonest shift date
  asyncHandler(async (req, res) => {
    const allEvents = await getAllEvents();

    //recursion logic
    const sortedUpcomingEventsDates = sortUpcomingEventsDates(allEvents);

    const sortedEvents = sortEventsByEventDate(sortedUpcomingEventsDates);

    return res.status(200).json({
      sortedUpcomingEventsDates,
      sortedEvents,
    });
  }),
];

const filterEventsHandler = asyncHandler(async (req, res) => {
  const { venue, date, isOpen, isUpcoming, sort } = req.body;
  const validSorts = [
    SORT_OBJECT.EVENT_AZ.sortOption,
    SORT_OBJECT.OPENPOSITIONS.sortOption,
    SORT_OBJECT.SOONEST.sortOption,
  ];
  if (
    (venue !== undefined && typeof venue !== "string") ||
    (date !== undefined && (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date))) ||
    (isOpen !== undefined && typeof isOpen !== "boolean") ||
    (isUpcoming !== undefined && typeof isUpcoming !== "boolean") ||
    (sort !== undefined && !validSorts.includes(sort))
  ) {
    return res.status(400).json({ message: "Invalid event filter or sort option" });
  }

  const filters = Object.fromEntries(
    Object.entries(req.body).filter(
      ([key, value]) => Object.values(FILTER_OPTIONS).includes(key) && value
    )
  );
  return res.json(await filterEvents(filters, sort));
});

module.exports = {
  createNewEventHandler,
  getAllEventsHandler,
  updateEventInfoHandler,
  deleteEventHandler,
  getEventByIdHandler,

  searchEventsHandler,
  sortEventsHandler,
  filterEventsHandler,

  getSignedUpVolunteersHandler,
};

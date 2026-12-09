import {
  confirmUpload,
  createUploadTicket,
  deleteUploadedVideo,
  getMarketingVideos,
  updateVideoSlot,
} from "../services/content.service.js";

export async function getVideos(req, res, next) {
  try {
    res.json(await getMarketingVideos({ forPublic: true }));
  } catch (err) {
    next(err);
  }
}

export async function getVideoSettings(req, res, next) {
  try {
    res.json(await getMarketingVideos());
  } catch (err) {
    next(err);
  }
}

export async function updateVideo(req, res, next) {
  try {
    res.json(await updateVideoSlot(req.validated.body));
  } catch (err) {
    next(err);
  }
}

export async function createUploadUrl(req, res, next) {
  try {
    res.json(await createUploadTicket(req.validated.body));
  } catch (err) {
    next(err);
  }
}

export async function confirmVideoUpload(req, res, next) {
  try {
    const { slot } = req.validated.params;
    res.json(await confirmUpload({ slot, ...req.validated.body }));
  } catch (err) {
    next(err);
  }
}

export async function deleteVideoUpload(req, res, next) {
  try {
    res.json(await deleteUploadedVideo(req.validated.params.slot));
  } catch (err) {
    next(err);
  }
}
